package services

import (
	"context"
	"errors"
	"fmt"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
)

var ErrReferenceNotFound = errors.New("referenced category or payment method not found")

func ensureCategoryOwned(ctx context.Context, db *gorm.DB, userID uint, categoryID uint) error {
	return ensureOwned(ctx, db, &models.Category{}, "category", userID, categoryID)
}

func ensurePaymentMethodOwned(ctx context.Context, db *gorm.DB, userID uint, paymentMethodID uint) error {
	return ensureOwned(ctx, db, &models.PaymentMethod{}, "payment method", userID, paymentMethodID)
}

func ensureOwned(ctx context.Context, db *gorm.DB, model any, label string, userID uint, id uint) error {
	var count int64
	if err := db.WithContext(ctx).
		Model(model).
		Where("id = ? AND user_id = ?", id, userID).
		Count(&count).Error; err != nil {
		return fmt.Errorf("failed to verify %s: %w", label, err)
	}
	if count == 0 {
		return fmt.Errorf("%w: %s %d", ErrReferenceNotFound, label, id)
	}
	return nil
}

type referenceColumns struct {
	owned     string
	groupSync string
}

// ensureNotReferenced returns ErrInUse while a record, a recurring expense or a shared group's sync still uses the row.
func ensureNotReferenced(tx *gorm.DB, label string, columns referenceColumns, id uint) error {
	references := []struct {
		query  *gorm.DB
		reason string
	}{
		{tx.Model(&models.Record{}).Where(columns.owned+" = ?", id), "is referenced by active records"},
		{tx.Model(&models.RecurringExpense{}).Where(columns.owned+" = ?", id), "is used by a recurring expense"},
		{tx.Model(&models.GroupMember{}).Where(columns.groupSync+" = ? AND sync_enabled = ?", id, true), "is used by a shared group for your synced records"},
	}

	for _, reference := range references {
		var count int64
		if err := reference.query.Count(&count).Error; err != nil {
			return err
		}
		if count > 0 {
			return fmt.Errorf("%w: cannot delete %s that %s", ErrInUse, label, reference.reason)
		}
	}
	return nil
}
