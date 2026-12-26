package services

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var ErrEmailTaken = errors.New("email already registered")

var skipIfEmailTaken = clause.OnConflict{
	Columns:     []clause.Column{{Name: "email"}},
	TargetWhere: clause.Where{Exprs: []clause.Expression{clause.Eq{Column: "deleted_at", Value: nil}}},
	DoNothing:   true,
}

const (
	AccountDeletionGraceDays = 7
)

const (
	PasswordResetTokenDuration = 30 * time.Minute
	PasswordResetTokenBytes    = 32
)

type UserService struct {
	db                   *gorm.DB
	mailService          *MailService
	legalDocumentService *LegalDocumentService
}

func NewUserService(db *gorm.DB, mailService *MailService, legalDocumentService *LegalDocumentService) *UserService {
	return &UserService{
		db:                   db,
		mailService:          mailService,
		legalDocumentService: legalDocumentService,
	}
}

func (s *UserService) GetUserByExample(ctx context.Context, example models.User) (*models.User, error) {
	var user models.User
	if err := s.db.WithContext(ctx).
		Where(&example).
		First(&user).
		Error; err != nil {
		return nil, err
	}

	return &user, nil
}

func (s *UserService) CreateUser(ctx context.Context, req requests.RegisterRequest) (*models.User, error) {
	if req.Email == "" || req.Password == "" || req.Name == "" {
		return nil, invalidInput("email, password and name are required")
	}
	if err := validateNewPassword(req.Password); err != nil {
		return nil, err
	}

	req.Email = utils.NormalizeEmail(req.Email)

	tx := s.db.WithContext(ctx).Begin()

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	var existingUser models.User
	if err := tx.Where("LOWER(email) = ?", req.Email).First(&existingUser).Error; err == nil {
		tx.Rollback()
		return nil, ErrEmailTaken
	}

	hashedPassword, err := utils.HashPassword(req.Password)
	if err != nil {
		tx.Rollback()
		return nil, err
	}

	user := models.User{
		Email:    req.Email,
		Password: hashedPassword,
		Name:     req.Name,
	}

	created := tx.Clauses(skipIfEmailTaken).Create(&user)
	if created.Error != nil {
		tx.Rollback()
		return nil, created.Error
	}
	if created.RowsAffected == 0 {
		tx.Rollback()
		return nil, ErrEmailTaken
	}

	user.PPID = utils.GeneratePPID(os.Getenv("PPID_SECRET"), user.ID)
	if err = tx.Model(&user).Update("ppid", user.PPID).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	language := types.EnglishLanguage
	if req.Language != nil && types.LanguageType(*req.Language) == types.MacedonianLanguage {
		language = types.MacedonianLanguage
	}

	defaultSetting := models.Setting{
		UserID:   user.ID,
		Language: language,
		Currency: types.MacedonianDenar,
	}

	if err = tx.Create(&defaultSetting).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	defaultPaymentMethods := getDefaultPaymentMethods(user.ID, language)

	if err = tx.Create(&defaultPaymentMethods).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	defaultCategories := getDefaultCategories(user.ID, language)

	if err = tx.Create(&defaultCategories).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	shoppingColor := *defaultCategories[5].Color
	transportColor := *defaultCategories[2].Color
	foodColor := *defaultCategories[0].Color

	defaultTrendReports := []models.TrendReport{
		{UserID: user.ID, Color: &shoppingColor, Categories: []models.Category{defaultCategories[5]}},
		{UserID: user.ID, Color: &transportColor, Categories: []models.Category{defaultCategories[2]}},
		{UserID: user.ID, Color: &foodColor, Categories: []models.Category{defaultCategories[0], defaultCategories[7]}},
	}

	for i := range defaultTrendReports {
		if err = tx.Create(&defaultTrendReports[i]).Error; err != nil {
			tx.Rollback()
			return nil, err
		}
	}

	if s.legalDocumentService.IsEnabled() && len(req.AcceptedDocumentIds) > 0 {
		if err = s.legalDocumentService.AcceptDocumentsTx(ctx, tx, user.ID, req.AcceptedDocumentIds, req.IpAddress, req.UserAgent); err != nil {
			tx.Rollback()
			return nil, err
		}
	}

	if err = tx.Commit().Error; err != nil {
		return nil, err
	}

	return &user, nil
}

func (s *UserService) DeleteUser(ctx context.Context, userID uint) error {
	tx := s.db.WithContext(ctx).Begin()

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	var user models.User
	if err := tx.Where("id = ?", userID).First(&user).Error; err != nil {
		tx.Rollback()
		return errors.New("user not found")
	}

	if err := tx.Delete(&user).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to schedule user deletion: %w", err)
	}

	if err := tx.Commit().Error; err != nil {
		return fmt.Errorf("failed to commit account deletion scheduling: %w", err)
	}

	var language types.LanguageType
	var setting models.Setting
	if err := s.db.WithContext(ctx).Where("user_id = ?", userID).First(&setting).Error; err == nil {
		language = setting.Language
	} else {
		language = types.EnglishLanguage
	}

	go s.sendAccountDeletionEmail(user.Email, user.Name, "initial", language)

	return nil
}

// GetUserByEmailUnscoped returns the active user with the email, or else the most recently deleted one.
// Both can exist when someone registers again before their deleted account is anonymized.
func (s *UserService) GetUserByEmailUnscoped(ctx context.Context, email string) (*models.User, error) {
	email = utils.NormalizeEmail(email)
	var user models.User
	if err := s.db.WithContext(ctx).Unscoped().
		Where("LOWER(email) = ?", email).
		Order("deleted_at DESC NULLS FIRST, id DESC").
		Take(&user).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

func (s *UserService) ReactivateUser(ctx context.Context, userID uint) error {
	return s.db.WithContext(ctx).Unscoped().Model(&models.User{}).Where("id = ?", userID).Update("deleted_at", nil).Error
}

func (s *UserService) ChangePassword(ctx context.Context, userID uint, req requests.ChangePasswordRequest) error {
	if req.NewPassword != req.ConfirmPassword {
		return errors.New("passwords do not match")
	}
	if err := validateNewPassword(req.NewPassword); err != nil {
		return err
	}

	var user models.User
	if err := s.db.WithContext(ctx).Where("id = ?", userID).First(&user).Error; err != nil {
		return errors.New("user not found")
	}

	if err := utils.CheckPassword(req.CurrentPassword, user.Password); err != nil {
		return errors.New("current password is incorrect")
	}

	hashedPassword, err := utils.HashPassword(req.NewPassword)
	if err != nil {
		return err
	}

	if err := s.db.WithContext(ctx).Model(&user).Update("password", hashedPassword).Error; err != nil {
		return err
	}

	return nil
}

func (s *UserService) UpdateUser(ctx context.Context, userID uint, req requests.UpdateUserRequest) (*models.User, error) {
	var user models.User
	if err := s.db.WithContext(ctx).Where("id = ?", userID).First(&user).Error; err != nil {
		return nil, errors.New("user not found")
	}

	if err := s.db.WithContext(ctx).Model(&user).Update("name", req.Name).Error; err != nil {
		return nil, err
	}

	return &user, nil
}

func (s *UserService) RequestPasswordReset(ctx context.Context, email string) error {
	email = utils.NormalizeEmail(email)
	var user models.User
	err := s.db.WithContext(ctx).Where("LOWER(email) = ?", email).First(&user).Error
	if err != nil {
		return nil
	}

	plainToken, tokenHash, err := generateResetToken()
	if err != nil {
		return fmt.Errorf("failed to generate reset token: %w", err)
	}

	tx := s.db.WithContext(ctx).Begin()

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	if err := tx.Model(&models.PasswordResetToken{}).
		Where("user_id = ? AND used_at IS NULL", user.ID).
		Update("used_at", time.Now()).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to invalidate existing tokens: %w", err)
	}

	resetToken := models.PasswordResetToken{
		UserID:    user.ID,
		TokenHash: tokenHash,
		ExpiresAt: time.Now().Add(PasswordResetTokenDuration),
	}
	if err := tx.Create(&resetToken).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to store reset token: %w", err)
	}

	if err := tx.Commit().Error; err != nil {
		return fmt.Errorf("failed to commit password reset token: %w", err)
	}

	var language types.LanguageType
	var setting models.Setting
	if err := s.db.WithContext(ctx).Where("user_id = ?", user.ID).First(&setting).Error; err == nil {
		language = setting.Language
	} else {
		language = types.EnglishLanguage
	}

	go s.sendPasswordResetEmail(user.Email, user.Name, plainToken, language)

	return nil
}

func (s *UserService) ResetPassword(ctx context.Context, token string, newPassword string) (*models.User, error) {
	if err := validateNewPassword(newPassword); err != nil {
		return nil, err
	}

	tokenHash := hashResetToken(token)

	tx := s.db.WithContext(ctx).Begin()

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	var resetToken models.PasswordResetToken
	if err := tx.Where("token_hash = ? AND used_at IS NULL AND expires_at > ?", tokenHash, time.Now()).
		First(&resetToken).Error; err != nil {
		tx.Rollback()
		return nil, errors.New("invalid or expired reset token")
	}

	now := time.Now()
	if err := tx.Model(&resetToken).Update("used_at", now).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("failed to mark token as used: %w", err)
	}

	hashedPassword, err := utils.HashPassword(newPassword)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	if err := tx.Model(&models.User{}).
		Where("id = ?", resetToken.UserID).
		Update("password", hashedPassword).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("failed to update password: %w", err)
	}

	if err := tx.Model(&models.PasswordResetToken{}).
		Where("user_id = ? AND used_at IS NULL", resetToken.UserID).
		Update("used_at", now).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("failed to invalidate remaining tokens: %w", err)
	}

	var user models.User
	if err := tx.First(&user, resetToken.UserID).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("failed to fetch user: %w", err)
	}

	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("failed to commit password reset: %w", err)
	}

	return &user, nil
}

func generateResetToken() (plain string, hash string, err error) {
	b := make([]byte, PasswordResetTokenBytes)
	if _, err := rand.Read(b); err != nil {
		return "", "", fmt.Errorf("failed to generate random token: %w", err)
	}
	plain = base64.RawURLEncoding.EncodeToString(b)
	return plain, hashResetToken(plain), nil
}

func hashResetToken(plainToken string) string {
	h := sha256.Sum256([]byte(plainToken))
	return base64.RawURLEncoding.EncodeToString(h[:])
}

func (s *UserService) CleanupExpiredResetTokens(ctx context.Context) (int64, error) {
	result := s.db.WithContext(ctx).
		Where("expires_at < ? OR used_at IS NOT NULL", time.Now()).
		Delete(&models.PasswordResetToken{})

	if result.Error != nil {
		return 0, result.Error
	}

	return result.RowsAffected, nil
}

func getDefaultPaymentMethods(userID uint, language types.LanguageType) []models.PaymentMethod {
	if language == types.MacedonianLanguage {
		return []models.PaymentMethod{
			{UserID: userID, Name: "Кеш"},
			{UserID: userID, Name: "Картичка"},
		}
	}
	return []models.PaymentMethod{
		{UserID: userID, Name: "Cash"},
		{UserID: userID, Name: "Card"},
	}
}

func getDefaultCategories(userID uint, language types.LanguageType) []models.Category {
	if language == types.MacedonianLanguage {
		return []models.Category{
			{UserID: userID, Name: "Храна", Type: types.Expense, Description: utils.Ptr("Оброци, јадење надвор (ресторани, брза храна итн.)"), Color: utils.Ptr("#FF5733")},
			{UserID: userID, Name: "Намирници", Type: types.Expense, Description: utils.Ptr("Купување во маркет, свежи производи, домашни потреби"), Color: utils.Ptr("#4EFF33")},
			{UserID: userID, Name: "Транспорт", Type: types.Expense, Description: utils.Ptr("Гориво, јавен превоз, такси, паркирање"), Color: utils.Ptr("#33CFFF")},
			{UserID: userID, Name: "Домување", Type: types.Expense, Description: utils.Ptr("Кирија, хипотека, данок на имот, одржување на дом"), Color: utils.Ptr("#FF33A8")},
			{UserID: userID, Name: "Медицина", Type: types.Expense, Description: utils.Ptr("Доктор, лекарства, осигурување"), Color: utils.Ptr("#FF3333")},
			{UserID: userID, Name: "Шопинг", Type: types.Expense, Description: utils.Ptr("Облека, додатоци, општо купување"), Color: utils.Ptr("#FF9F33")},
			{UserID: userID, Name: "Забава", Type: types.Expense, Description: utils.Ptr("Филмови, концерти, игри, хобија, стриминг сервиси"), Color: utils.Ptr("#F433FF")},
			{UserID: userID, Name: "Пијалаци", Type: types.Expense, Description: utils.Ptr("Кафе, безалкохолни пијалаци, алкохол, вода"), Color: utils.Ptr("#33FFD1")},
			{UserID: userID, Name: "Долгови и заеми", Type: types.Expense, Description: utils.Ptr("Кредитни картички, лични или студентски заеми"), Color: utils.Ptr("#A833FF")},
			{UserID: userID, Name: "Подароци и донации", Type: types.Expense, Description: utils.Ptr("Хуманитарни прилози, подароци за роденден и свадба"), Color: utils.Ptr("#FFD733")},
			{UserID: userID, Name: "Домашни миленици", Type: types.Expense, Description: utils.Ptr("Храна за миленици, ветеринар, нега, додатоци"), Color: utils.Ptr("#33FF57")},
			{UserID: userID, Name: "Останато", Type: types.Expense, Description: utils.Ptr("Трошоци кои не спаѓаат во други категории"), Color: utils.Ptr("#8A8A8A")},
			{UserID: userID, Name: "Приход", Type: types.Income, Description: utils.Ptr("Плата, инвестиции, подароци, поврат на средства"), Color: utils.Ptr("#33FFB5")},
		}
	}
	return []models.Category{
		{UserID: userID, Name: "Food", Type: types.Expense, Description: utils.Ptr("Meals, dining out (restaurants, takeout, fast food, etc.)"), Color: utils.Ptr("#FF5733")},
		{UserID: userID, Name: "Groceries", Type: types.Expense, Description: utils.Ptr("Supermarket purchases, fresh produce, household food supplies"), Color: utils.Ptr("#4EFF33")},
		{UserID: userID, Name: "Transportation", Type: types.Expense, Description: utils.Ptr("Gas, public transport, ride-sharing, parking fees"), Color: utils.Ptr("#33CFFF")},
		{UserID: userID, Name: "Housing", Type: types.Expense, Description: utils.Ptr("Rent, mortgage, property taxes, home maintenance"), Color: utils.Ptr("#FF33A8")},
		{UserID: userID, Name: "Medical", Type: types.Expense, Description: utils.Ptr("Doctor visits, medication, insurance co-pays"), Color: utils.Ptr("#FF3333")},
		{UserID: userID, Name: "Shopping", Type: types.Expense, Description: utils.Ptr("Clothes, accessories, general retail purchases"), Color: utils.Ptr("#FF9F33")},
		{UserID: userID, Name: "Entertainment", Type: types.Expense, Description: utils.Ptr("Movies, concerts, gaming, hobbies, streaming services"), Color: utils.Ptr("#F433FF")},
		{UserID: userID, Name: "Drinks", Type: types.Expense, Description: utils.Ptr("Coffee, soft drinks, alcohol, bottled water"), Color: utils.Ptr("#33FFD1")},
		{UserID: userID, Name: "Debt & Loans", Type: types.Expense, Description: utils.Ptr("Credit card payments, personal or student loans"), Color: utils.Ptr("#A833FF")},
		{UserID: userID, Name: "Gifts & Donations", Type: types.Expense, Description: utils.Ptr("Charity contributions, birthday and wedding gifts"), Color: utils.Ptr("#FFD733")},
		{UserID: userID, Name: "Pets", Type: types.Expense, Description: utils.Ptr("Pet food, vet visits, grooming, pet accessories"), Color: utils.Ptr("#33FF57")},
		{UserID: userID, Name: "Others", Type: types.Expense, Description: utils.Ptr("Any expenses that don't fit other categories"), Color: utils.Ptr("#8A8A8A")},
		{UserID: userID, Name: "Income", Type: types.Income, Description: utils.Ptr("Salary, freelance, investments, gifts, refunds, and rebates"), Color: utils.Ptr("#33FFB5")},
	}
}

// GetUsersForDeletionReminder returns the users whose deletion becomes final within a day.
// Accounts whose owner registered again are left out, because logging in no longer restores them.
func (s *UserService) GetUsersForDeletionReminder(ctx context.Context) ([]models.User, error) {
	var users []models.User
	now := time.Now()
	windowStart := now.AddDate(0, 0, -AccountDeletionGraceDays)
	windowEnd := now.AddDate(0, 0, -(AccountDeletionGraceDays - 1))

	if err := s.db.WithContext(ctx).Unscoped().
		Where("deleted_at IS NOT NULL AND deleted_at BETWEEN ? AND ? AND email NOT LIKE ?", windowStart, windowEnd, "[Deleted User%").
		Where("NOT EXISTS (SELECT 1 FROM users newer WHERE LOWER(newer.email) = LOWER(users.email) AND newer.id > users.id)").
		Find(&users).Error; err != nil {
		return nil, err
	}
	return users, nil
}

func (s *UserService) GetUsersForFinalDeletion(ctx context.Context) ([]models.User, error) {
	var users []models.User
	threshold := time.Now().AddDate(0, 0, -AccountDeletionGraceDays)

	if err := s.db.WithContext(ctx).Unscoped().
		Where("deleted_at IS NOT NULL AND deleted_at <= ? AND email NOT LIKE ?", threshold, "[Deleted User%").
		Find(&users).Error; err != nil {
		return nil, err
	}
	return users, nil
}

func (s *UserService) SendDeletionReminderEmail(ctx context.Context, user models.User) {
	var language types.LanguageType
	var setting models.Setting
	if err := s.db.WithContext(ctx).Where("user_id = ?", user.ID).First(&setting).Error; err == nil {
		language = setting.Language
	} else {
		language = types.EnglishLanguage
	}

	s.sendAccountDeletionEmail(user.Email, user.Name, "reminder", language)
}

// FinalizeUserDeletion anonymizes a soft-deleted user and all their data, also what they deleted earlier, and hard-deletes their budgets, challenges, sessions, reset tokens and OAuth grants.
// The user is re-checked inside the transaction to guard against a concurrent reactivation.
func (s *UserService) FinalizeUserDeletion(ctx context.Context, userID uint) error {
	tx := s.db.WithContext(ctx).Begin()

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	var user models.User
	if err := tx.Unscoped().Where("id = ? AND deleted_at IS NOT NULL", userID).First(&user).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("user %d not found or already reactivated: %w", userID, err)
	}

	now := time.Now()

	if err := releaseUserGroupsTx(tx, userID); err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to release shared groups: %w", err)
	}

	if err := tx.Unscoped().Model(&models.Category{}).Where("user_id = ?", userID).Updates(map[string]any{
		"name":        gorm.Expr("CONCAT('[Deleted Category #', id, ']')"),
		"description": gorm.Expr("CONCAT('[Deleted Category #', id, ']')"),
		"color":       nil,
		"deleted_at":  now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize categories: %w", err)
	}

	if err := tx.Unscoped().Model(&models.Record{}).Where("user_id = ?", userID).Updates(map[string]any{
		"description":            gorm.Expr("CONCAT('[Deleted Record #', id, ']')"),
		"place":                  nil,
		"synced_place":           nil,
		"synced_description":     nil,
		"amount":                 0,
		"is_want":                false,
		"group_id":               nil,
		"group_expense_share_id": nil,
		"group_sync_detached_at": nil,
		"deleted_at":             now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize records: %w", err)
	}

	if err := tx.Unscoped().Model(&models.RecurringExpense{}).Where("user_id = ?", userID).Updates(map[string]any{
		"description": gorm.Expr("CONCAT('[Deleted Recurring Expense #', id, ']')"),
		"place":       nil,
		"amount":      0,
		"is_want":     false,
		"is_active":   false,
		"deleted_at":  now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize recurring expenses: %w", err)
	}

	if err := tx.Unscoped().Model(&models.PaymentMethod{}).Where("user_id = ?", userID).Updates(map[string]any{
		"name":       gorm.Expr("CONCAT('[Deleted Payment Method #', id, ']')"),
		"deleted_at": now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize payment methods: %w", err)
	}

	if err := tx.Unscoped().Model(&models.TrendReport{}).Where("user_id = ?", userID).Updates(map[string]any{
		"title":       gorm.Expr("CONCAT('[Deleted Trend Report #', id, ']')"),
		"description": gorm.Expr("CONCAT('[Deleted Trend Report #', id, ']')"),
		"color":       nil,
		"deleted_at":  now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize trend reports: %w", err)
	}

	if err := tx.Unscoped().Model(&models.Setting{}).Where("user_id = ?", userID).Updates(map[string]any{
		"language":   gorm.Expr("CONCAT('[Deleted Setting #', id, ']')"),
		"currency":   gorm.Expr("CONCAT('[Deleted Setting #', id, ']')"),
		"deleted_at": now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize settings: %w", err)
	}

	if err := tx.Unscoped().Model(&models.UserLegalAcceptance{}).Where("user_id = ?", userID).Updates(map[string]any{
		"ip_address": gorm.Expr("CONCAT('[Deleted UserLegalAcceptance #', id, ']')"),
		"user_agent": gorm.Expr("CONCAT('[Deleted UserLegalAcceptance #', id, ']')"),
		"deleted_at": now,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize legal acceptances: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.Budget{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete budgets: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.Challenge{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete challenges: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.Session{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete sessions: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.PasswordResetToken{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete password reset tokens: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.OAuthAuthorization{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete oauth authorizations: %w", err)
	}

	if err := tx.Where("user_id = ?", userID).Delete(&models.OAuthGrant{}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to delete oauth grants: %w", err)
	}

	randomBytes := make([]byte, 32)
	if _, err := rand.Read(randomBytes); err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to generate random password: %w", err)
	}
	hashedPassword, err := utils.HashPassword(base64.RawURLEncoding.EncodeToString(randomBytes))
	if err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to hash random password: %w", err)
	}

	anonymized := fmt.Sprintf("[Deleted User #%d]", userID)
	if err := tx.Unscoped().Model(&user).Updates(map[string]any{
		"email":    anonymized,
		"name":     anonymized,
		"password": hashedPassword,
	}).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("failed to anonymize user: %w", err)
	}

	if err := tx.Commit().Error; err != nil {
		return fmt.Errorf("failed to commit final user deletion: %w", err)
	}

	return nil
}

func (s *UserService) sendAccountDeletionEmail(email, name, period string, language types.LanguageType) {
	var deletePeriod string
	if period == "reminder" {
		deletePeriod = "tomorrow"
		if language == types.MacedonianLanguage {
			deletePeriod = "утре"
		}
	} else {
		deletePeriod = "in 7 days"
		if language == types.MacedonianLanguage {
			deletePeriod = "за 7 дена"
		}
	}

	reactivateURL := fmt.Sprintf("%s/login?lang=%s", os.Getenv("FRONTEND_URL"), string(language))

	body, err := s.mailService.RenderTemplate(AccountDeletionTemplate, language, map[string]string{
		"UserName":      name,
		"DeletePeriod":  deletePeriod,
		"ReactivateURL": reactivateURL,
	})
	if err != nil {
		log.Printf("failed to render account deletion email template: %v", err)
		return
	}

	subject := s.mailService.GetEmailSubject(AccountDeletionTemplate, language)

	if err := s.mailService.SendHTML(email, subject, body); err != nil {
		log.Printf("failed to send account deletion email to %s: %v", email, err)
	}
}

func (s *UserService) sendPasswordResetEmail(email, name, token string, language types.LanguageType) {
	resetURL := fmt.Sprintf("%s/reset-password?token=%s&lang=%s", os.Getenv("FRONTEND_URL"), token, string(language))

	body, err := s.mailService.RenderTemplate(PasswordResetTemplate, language, map[string]string{
		"UserName": name,
		"ResetURL": resetURL,
	})
	if err != nil {
		log.Printf("failed to render password reset email template: %v", err)
		return
	}

	subject := s.mailService.GetEmailSubject(PasswordResetTemplate, language)

	if err := s.mailService.SendHTML(email, subject, body); err != nil {
		log.Printf("failed to send reset email to %s: %v", email, err)
	}
}
