package services

import (
	"errors"
	"fmt"

	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var ErrReferenceNotFound = errors.New("referenced category or payment method not found")

var categoryReferences = referenceColumns{owned: "category_id", groupSync: "sync_category_id"}

var paymentMethodReferences = referenceColumns{owned: "payment_method_id", groupSync: "sync_payment_method_id"}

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

// staysWant tells whether an expense marked as a want keeps its mark in the category. Income is never a want.
func staysWant(tx *gorm.DB, isWant bool, categoryID uint) (bool, error) {
	if !isWant {
		return false, nil
	}
	var found []uint
	if err := tx.Model(&models.Category{}).
		Clauses(lockAgainstDeletion).
		Where("id = ? AND type = ?", categoryID, types.Expense).
		Pluck("id", &found).Error; err != nil {
		return false, fmt.Errorf("failed to verify category type: %w", err)
	}
	return len(found) > 0, nil
}

type referenceColumns struct {
	owned     string
	groupSync string
}

type reference struct {
	query  *gorm.DB
	reason string
}

func recurringReference(tx *gorm.DB, columns referenceColumns, id uint) reference {
	return reference{tx.Model(&models.RecurringExpense{}).Where(columns.owned+" = ?", id), "is used by a recurring expense"}
}

// groupSyncReference leaves out deleted groups, whose members keep their sync settings.
func groupSyncReference(tx *gorm.DB, columns referenceColumns, id uint) reference {
	query := tx.Model(&models.GroupMember{}).
		Where(columns.groupSync+" = ? AND sync_enabled = ?", id, true).
		Where("group_id IN (?)", tx.Model(&models.Group{}).Select("id"))
	return reference{query, "is used by a shared group for your synced records"}
}

// ensureNotReferenced returns ErrInUse while a record, a recurring expense or a shared group's sync still uses the row.
func ensureNotReferenced(tx *gorm.DB, label string, columns referenceColumns, id uint) error {
	return refuseWhileUsed("delete "+label,
		reference{tx.Model(&models.Record{}).Where(columns.owned+" = ?", id), "is referenced by active records"},
		recurringReference(tx, columns, id),
		groupSyncReference(tx, columns, id),
	)
}

// ensureNotNeededAsExpense returns ErrInUse while a budget, a challenge, a recurring expense or a shared group's sync relies on the category being an expense.
func ensureNotNeededAsExpense(tx *gorm.DB, categoryID uint) error {
	return refuseWhileUsed("change the type of a category",
		reference{tx.Model(&models.BudgetCategory{}).Where("category_id = ?", categoryID), "is used by a budget"},
		reference{tx.Model(&models.Challenge{}).Where("category_id = ?", categoryID), "is used by a challenge"},
		recurringReference(tx, categoryReferences, categoryID),
		groupSyncReference(tx, categoryReferences, categoryID),
	)
}

func refuseWhileUsed(action string, references ...reference) error {
	for _, reference := range references {
		var count int64
		if err := reference.query.Count(&count).Error; err != nil {
			return err
		}
		if count > 0 {
			return fmt.Errorf("%w: cannot %s that %s", ErrInUse, action, reference.reason)
		}
	}
	return nil
}
