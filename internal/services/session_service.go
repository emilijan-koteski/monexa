package services

import (
	"context"
	"errors"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
)

var ErrSessionReused = errors.New("refresh token was already used")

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

// IsFamilyActive reports whether the user still has a usable session in the family.
func (s *SessionService) IsFamilyActive(ctx context.Context, userID uint, tokenFamily string) (bool, error) {
	var active bool
	err := s.db.WithContext(ctx).Raw(
		"SELECT EXISTS (SELECT 1 FROM sessions WHERE token_family = ? AND user_id = ? AND is_revoked = false AND expires_at > ?)",
		tokenFamily, userID, time.Now(),
	).Scan(&active).Error
	return active, err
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
// whole family, unless it happens within refreshReuseGrace, as it does when two tabs refresh at the same time.
func (s *SessionService) RotateSession(ctx context.Context, sessionID string, newSession models.Session) (*models.Session, error) {
	reused := false
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockUserSessions(tx, newSession.UserID); err != nil {
			return err
		}

		var current models.Session
		if err := tx.Where("id = ? AND user_id = ?", sessionID, newSession.UserID).First(&current).Error; err != nil {
			return err
		}

		now := time.Now()
		if !current.IsRevoked {
			if err := tx.Model(&current).Updates(map[string]any{"is_revoked": true, "rotated_at": now}).Error; err != nil {
				return err
			}
		} else {
			retried, err := isRecentRotation(tx, current, now)
			if err != nil {
				return err
			}
			if !retried {
				reused = true
				return revokeSessionFamily(tx, current.TokenFamily)
			}
		}

		newSession.TokenFamily = current.TokenFamily
		return tx.Create(&newSession).Error
	})
	if err != nil {
		return nil, err
	}
	if reused {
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

// isRecentRotation reports whether the revoked session was just replaced and its family is still signed in.
func isRecentRotation(tx *gorm.DB, session models.Session, now time.Time) (bool, error) {
	if session.RotatedAt == nil || now.Sub(*session.RotatedAt) > refreshReuseGrace {
		return false, nil
	}

	var active int64
	err := tx.Model(&models.Session{}).
		Where("token_family = ? AND is_revoked = ?", session.TokenFamily, false).
		Count(&active).Error
	return active > 0, err
}

func revokeSessionFamily(tx *gorm.DB, tokenFamily string) error {
	return tx.Model(&models.Session{}).Where("token_family = ?", tokenFamily).Update("is_revoked", true).Error
}

// lockUserSessions makes session changes of one user wait for each other, so a revocation cannot miss a session that
// is being rotated in. Unlike lockUserRow it also accepts deleted users.
func lockUserSessions(tx *gorm.DB, userID uint) error {
	return tx.Exec("SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE", userID).Error
}
