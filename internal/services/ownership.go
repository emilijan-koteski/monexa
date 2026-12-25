package services

import (
	"errors"
	"fmt"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var ErrReferenceNotFound = errors.New("referenced category or payment method not found")

var lockAgainstDeletion = clause.Locking{Strength: "KEY SHARE"}

func ensureCategoryOwned(tx *gorm.DB, userID uint, categoryID uint) error {
	return ensureOwned(tx, &models.Category{}, "category", userID, categoryID)
}

func ensurePaymentMethodOwned(tx *gorm.DB, userID uint, paymentMethodID uint) error {
	return ensureOwned(tx, &models.PaymentMethod{}, "payment method", userID, paymentMethodID)
}

// ensureOwned also keeps the row from being deleted until the transaction that refers to it ends.
func ensureOwned(tx *gorm.DB, model any, label string, userID uint, id uint) error {
	var found []uint
	if err := tx.Model(model).
		Clauses(lockAgainstDeletion).
		Where("id = ? AND user_id = ?", id, userID).
		Pluck("id", &found).Error; err != nil {
		return fmt.Errorf("failed to verify %s: %w", label, err)
	}
	if len(found) == 0 {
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
