package services

import (
	"context"
	"errors"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
)

var ErrSessionReused = errors.New("refresh token was already used")

type sessionReuse int

const (
	noReuse sessionReuse = iota
	simultaneousRefresh
	lostReply
	suspiciousReuse
)

type SessionService struct {
	db *gorm.DB
}

func NewSessionService(db *gorm.DB) *SessionService {
	return &SessionService{db: db}
}

func (s *SessionService) CreateSessionFromExample(ctx context.Context, example models.Session) (*models.Session, error) {
	if example.ID == "" {
		return nil, errors.New("id is required")
	}
	if example.UserID == 0 {
		return nil, errors.New("user id is required")
	}
	if example.RefreshToken == "" {
		return nil, errors.New("refresh token is required")
	}
	if example.TokenFamily == "" {
		return nil, errors.New("token family is required")
	}
	if example.ExpiresAt.Before(time.Now()) {
		return nil, errors.New("expiration time must be in the future")
	}

	if err := s.db.WithContext(ctx).Create(&example).Error; err != nil {
		return nil, err
	}

	return &example, nil
}

// UseSession reports whether the sign-in the session belongs to is still active, and records the session's first use.
func (s *SessionService) UseSession(ctx context.Context, userID uint, sessionID string) (bool, error) {
	db := s.db.WithContext(ctx)
	now := time.Now()

	var session struct {
		Active bool
		Used   bool
	}
	err := db.Raw(`
		SELECT s.used_at IS NOT NULL AS used,
			EXISTS (SELECT 1 FROM sessions f WHERE f.token_family = s.token_family AND f.is_revoked = false AND f.expires_at > ?) AS active
		FROM sessions s
		WHERE s.id = ? AND s.user_id = ?`, now, sessionID, userID).Scan(&session).Error
	if err != nil || !session.Active || session.Used {
		return session.Active, err
	}

	err = db.Model(&models.Session{}).Where("id = ? AND used_at IS NULL", sessionID).Update("used_at", now).Error
	return true, err
}

// RevokeSession ends the sign-in the session belongs to, including every session it was rotated into.
func (s *SessionService) RevokeSession(ctx context.Context, userID uint, sessionID string) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUserSessions(tx, userID); err != nil {
			return err
		}

		var session models.Session
		if err := tx.Where("id = ? AND user_id = ?", sessionID, userID).First(&session).Error; err != nil {
			return err
		}
		return revokeSessionFamily(tx, session.TokenFamily)
	})
}

// CleanupExpiredSessions keeps revoked sessions until they expire, because reusing one is how a stolen refresh token is noticed.
func (s *SessionService) CleanupExpiredSessions(ctx context.Context) (int64, error) {
	result := s.db.WithContext(ctx).
		Where("expires_at < ?", time.Now()).
		Delete(&models.Session{})

	if result.Error != nil {
		return 0, result.Error
	}

	return result.RowsAffected, nil
}

func (s *SessionService) GetUserSessions(ctx context.Context, userID uint) ([]models.Session, error) {
	var sessions []models.Session
	err := s.db.WithContext(ctx).
		Where("user_id = ? AND is_revoked = ? AND expires_at > ?", userID, false, time.Now()).
		Find(&sessions).Error

	if err != nil {
		return nil, err
	}

	return sessions, nil
}

// RotateSession replaces a session with a new one in the same family. Reusing an already replaced session revokes the
// whole family, unless reuseOf finds a harmless explanation.
func (s *SessionService) RotateSession(ctx context.Context, sessionID string, newSession models.Session) (*models.Session, error) {
	reuse := noReuse
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUserSessions(tx, newSession.UserID); err != nil {
			return err
		}

		var current models.Session
		if err := tx.Where("id = ? AND user_id = ?", sessionID, newSession.UserID).First(&current).Error; err != nil {
			return err
		}

		now := time.Now()
		var err error
		if reuse, err = reuseOf(tx, current, now); err != nil {
			return err
		}
		switch reuse {
		case noReuse:
			err = tx.Model(&current).Updates(map[string]any{
				"is_revoked": true,
				"rotated_at": now,
				"used_at":    gorm.Expr("COALESCE(used_at, ?)", now),
			}).Error
		case lostReply:
			if err = revokeSessionFamily(tx, current.TokenFamily); err == nil {
				err = tx.Model(&current).Update("rotated_at", now).Error
			}
		case suspiciousReuse:
			return revokeSessionFamily(tx, current.TokenFamily)
		}
		if err != nil {
			return err
		}

		newSession.TokenFamily = current.TokenFamily
		return tx.Create(&newSession).Error
	})
	if err != nil {
		return nil, err
	}
	if reuse == suspiciousReuse {
		return nil, ErrSessionReused
	}

	return &newSession, nil
}

func (s *SessionService) RevokeAllUserSessions(ctx context.Context, userID uint) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUserSessions(tx, userID); err != nil {
			return err
		}
		return tx.Model(&models.Session{}).Where("user_id = ?", userID).Update("is_revoked", true).Error
	})
}

// reuseOf explains why a refresh token is presented again. Two tabs may refresh at the same moment, and a phone that
// loses the reply only has the old token: then nobody has used the tokens that replaced it.
func reuseOf(tx *gorm.DB, session models.Session, now time.Time) (sessionReuse, error) {
	if !session.IsRevoked {
		return noReuse, nil
	}
	if session.RotatedAt == nil {
		return suspiciousReuse, nil
	}

	var family struct {
		Active          bool
		ReplacementUsed bool
	}
	err := tx.Raw(`
		SELECT COALESCE(bool_or(NOT is_revoked), false) AS active,
			COALESCE(bool_or(id <> ? AND used_at > ?), false) AS replacement_used
		FROM sessions
		WHERE token_family = ?`, session.ID, *session.RotatedAt, session.TokenFamily).Scan(&family).Error
	switch {
	case err != nil:
		return suspiciousReuse, err
	case !family.Active:
		return suspiciousReuse, nil
	case now.Sub(*session.RotatedAt) <= refreshReuseGrace:
		return simultaneousRefresh, nil
	case !family.ReplacementUsed:
		return lostReply, nil
	default:
		return suspiciousReuse, nil
	}
}

func revokeSessionFamily(tx *gorm.DB, tokenFamily string) error {
	return tx.Model(&models.Session{}).Where("token_family = ?", tokenFamily).Update("is_revoked", true).Error
}

// lockUserSessions makes session changes of one user wait for each other, so a revocation cannot miss a session that
// is being rotated in. Unlike lockUserRow it also accepts deleted users.
func lockUserSessions(tx *gorm.DB, userID uint) error {
	return tx.Exec("SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE", userID).Error
}
