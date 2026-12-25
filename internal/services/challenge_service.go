package services

import (
	"context"
	"errors"
	"fmt"
	"math"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/responses"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const maxChallengeLimit = 999

var (
	ErrChallengeExists       = errors.New("a challenge for the same category and period already exists")
	errNotOwnExpenseCategory = invalidInput("a challenge needs one of your own expense categories")
)

var skipIfChallengeExists = clause.OnConflict{
	Columns:   []clause.Column{{Name: "category_id"}, {Name: "period"}},
	DoNothing: true,
}

type ChallengeService struct {
	db *gorm.DB
}

func NewChallengeService(db *gorm.DB) *ChallengeService {
	return &ChallengeService{db: db}
}

func (s *ChallengeService) IsOwner(ctx context.Context, userID uint, challengeID uint) (bool, error) {
	var challenge models.Challenge
	if err := s.db.WithContext(ctx).Select("user_id").First(&challenge, challengeID).Error; err != nil {
		return false, err
	}
	return challenge.UserID == userID, nil
}

func (s *ChallengeService) GetAll(ctx context.Context, userID uint, req requests.ChallengeReadRequest) ([]responses.ChallengeResponse, error) {
	today, err := parseTodayOrDefault(req.Today)
	if err != nil {
		return nil, err
	}
	challenges, err := s.loadChallenges(ctx, "user_id = ?", userID)
	if err != nil {
		return nil, err
	}
	return s.withCurrentPeriod(ctx, userID, challenges, today)
}

func (s *ChallengeService) GetDetails(ctx context.Context, userID uint, challengeID uint, req requests.ChallengeReadRequest) (*responses.ChallengeDetailsResponse, error) {
	today, err := parseTodayOrDefault(req.Today)
	if err != nil {
		return nil, err
	}
	challenge, err := s.loadChallenge(ctx, challengeID)
	if err != nil {
		return nil, err
	}
	firstRecord, err := firstRecordDay(s.db.WithContext(ctx), userID, today)
	if err != nil {
		return nil, err
	}

	current := budgetPeriodContaining(today, challenge.Period)
	startedOn := challengeStart(challenge.Limits, current)
	history := historyPeriods(current, earlierOf(firstRecord, startedOn))
	from := earlierOf(history[len(history)-1].start, startedOn)
	days, err := s.loadCategoryDays(ctx, userID, []uint{challenge.CategoryID}, from, current.next)
	if err != nil {
		return nil, err
	}
	return challengeDetailsResponse(*challenge, days, history, startedOn, today), nil
}

func (s *ChallengeService) Create(ctx context.Context, userID uint, req requests.ChallengeRequest) (*responses.ChallengeResponse, error) {
	today, err := parseToday(req.Today)
	if err != nil {
		return nil, err
	}
	if req.Period != types.BudgetWeekly && req.Period != types.BudgetMonthly {
		return nil, invalidInput("invalid period")
	}
	if req.Limit == nil {
		return nil, invalidInput("invalid limit")
	}
	if err := validateChallengeLimit(*req.Limit); err != nil {
		return nil, err
	}

	challenge := models.Challenge{
		UserID:     userID,
		CategoryID: req.CategoryID,
		Period:     req.Period,
		Reminders:  req.Reminders == nil || *req.Reminders,
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockExpenseCategory(tx, userID, req.CategoryID); err != nil {
			return err
		}
		created := tx.Clauses(skipIfChallengeExists).Create(&challenge)
		if created.Error != nil {
			return fmt.Errorf("failed to create challenge: %w", created.Error)
		}
		if created.RowsAffected == 0 {
			return ErrChallengeExists
		}
		challenge.Limits = []models.ChallengeLimit{{
			ChallengeID:   challenge.ID,
			MaxCount:      *req.Limit,
			EffectiveFrom: budgetPeriodContaining(today, req.Period).start,
		}}
		if err := tx.Create(&challenge.Limits).Error; err != nil {
			return fmt.Errorf("failed to set limit: %w", err)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return s.onlyWithCurrentPeriod(ctx, challenge, today)
}

// Update changes the limit from the current period on, and the reminders; the category and period are fixed.
func (s *ChallengeService) Update(ctx context.Context, challengeID uint, req requests.ChallengeRequest) (*responses.ChallengeResponse, error) {
	today, err := parseToday(req.Today)
	if err != nil {
		return nil, err
	}
	if req.Limit != nil {
		if err := validateChallengeLimit(*req.Limit); err != nil {
			return nil, err
		}
	}
	updates := map[string]any{}
	if req.Reminders != nil {
		updates["reminders"] = *req.Reminders
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var challenge models.Challenge
		if err := withLimits(tx).Clauses(clause.Locking{Strength: "UPDATE"}).First(&challenge, challengeID).Error; err != nil {
			return err
		}
		periodStart := budgetPeriodContaining(today, challenge.Period).start
		if req.Limit != nil && *req.Limit != maxCountInForce(challenge.Limits, periodStart) {
			if err := setChallengeLimit(tx, challengeID, *req.Limit, periodStart); err != nil {
				return err
			}
		}
		return tx.Model(&models.Challenge{ID: challengeID}).Updates(updates).Error
	})
	if err != nil {
		return nil, err
	}
	challenge, err := s.loadChallenge(ctx, challengeID)
	if err != nil {
		return nil, err
	}
	return s.onlyWithCurrentPeriod(ctx, *challenge, today)
}

func (s *ChallengeService) Delete(ctx context.Context, challengeID uint) error {
	return s.db.WithContext(ctx).Delete(&models.Challenge{}, challengeID).Error
}

func withLimits(db *gorm.DB) *gorm.DB {
	return db.Preload("Limits", func(db *gorm.DB) *gorm.DB { return db.Order("effective_from") })
}

// loadChallenges reads the challenges with their limits from one snapshot, so a concurrent change is seen completely or not at all.
func (s *ChallengeService) loadChallenges(ctx context.Context, condition string, id uint) ([]models.Challenge, error) {
	var challenges []models.Challenge
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return withLimits(tx).Where(condition, id).Order("period, id").Find(&challenges).Error
	}, readOnlySnapshot())
	if err != nil {
		return nil, fmt.Errorf("failed to load challenges: %w", err)
	}
	return challenges, nil
}

func (s *ChallengeService) loadChallenge(ctx context.Context, challengeID uint) (*models.Challenge, error) {
	challenges, err := s.loadChallenges(ctx, "id = ?", challengeID)
	if err != nil {
		return nil, err
	}
	if len(challenges) == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return &challenges[0], nil
}

func (s *ChallengeService) onlyWithCurrentPeriod(ctx context.Context, challenge models.Challenge, today time.Time) (*responses.ChallengeResponse, error) {
	result, err := s.withCurrentPeriod(ctx, challenge.UserID, []models.Challenge{challenge}, today)
	if err != nil {
		return nil, err
	}
	return &result[0], nil
}

func (s *ChallengeService) withCurrentPeriod(ctx context.Context, userID uint, challenges []models.Challenge, today time.Time) ([]responses.ChallengeResponse, error) {
	result := make([]responses.ChallengeResponse, 0, len(challenges))
	if len(challenges) == 0 {
		return result, nil
	}

	from, until := today, today
	categoryIDs := make([]uint, 0, len(challenges))
	for _, challenge := range challenges {
		period := budgetPeriodContaining(today, challenge.Period)
		from = earlierOf(from, period.start)
		if period.next.After(until) {
			until = period.next
		}
		categoryIDs = append(categoryIDs, challenge.CategoryID)
	}
	days, err := s.loadCategoryDays(ctx, userID, categoryIDs, from, until)
	if err != nil {
		return nil, err
	}
	for _, challenge := range challenges {
		result = append(result, challengeResponse(challenge, days, today))
	}
	return result, nil
}

// loadCategoryDays counts the records of the categories per UTC day, from one day up to but not including another.
func (s *ChallengeService) loadCategoryDays(ctx context.Context, userID uint, categoryIDs []uint, from, until time.Time) ([]categoryDay, error) {
	var days []categoryDay
	if err := s.db.WithContext(ctx).
		Model(&models.Record{}).
		Select("category_id, (date at time zone 'UTC')::date as day, count(*) as expenses").
		Where("user_id = ? AND category_id IN ? AND date >= ? AND date < ?", userID, categoryIDs, from, until).
		Group("category_id, day").
		Scan(&days).Error; err != nil {
		return nil, fmt.Errorf("failed to count expenses: %w", err)
	}
	return days, nil
}

// lockExpenseCategory checks the category in the query that locks it, so that it cannot be deleted or become income until the transaction ends.
func lockExpenseCategory(tx *gorm.DB, userID uint, categoryID uint) error {
	if categoryID > math.MaxInt64 {
		return errNotOwnExpenseCategory
	}
	var found []uint
	if err := tx.Model(&models.Category{}).
		Clauses(lockAgainstDeletion).
		Where("id = ? AND user_id = ? AND type = ?", categoryID, userID, types.Expense).
		Pluck("id", &found).Error; err != nil {
		return fmt.Errorf("failed to verify category: %w", err)
	}
	if len(found) == 0 {
		return errNotOwnExpenseCategory
	}
	return nil
}

// setChallengeLimit applies a limit to the period that starts on the given day and to every later one.
func setChallengeLimit(tx *gorm.DB, challengeID uint, maxCount int64, periodStart time.Time) error {
	if err := tx.Where("challenge_id = ? AND effective_from >= ?", challengeID, periodStart).Delete(&models.ChallengeLimit{}).Error; err != nil {
		return fmt.Errorf("failed to remove replaced limits: %w", err)
	}
	limit := models.ChallengeLimit{ChallengeID: challengeID, MaxCount: maxCount, EffectiveFrom: periodStart}
	if err := tx.Create(&limit).Error; err != nil {
		return fmt.Errorf("failed to set limit: %w", err)
	}
	return nil
}

func validateChallengeLimit(limit int64) error {
	if limit < 1 || limit > maxChallengeLimit {
		return invalidInput(fmt.Sprintf("the limit must be from 1 to %d", maxChallengeLimit))
	}
	return nil
}
