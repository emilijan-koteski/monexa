package services

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/emilijan-koteski/monexa/internal/models"
	"gorm.io/gorm"
)

type DeletedItemService struct {
	db *gorm.DB
}

func NewDeletedItemService(db *gorm.DB) *DeletedItemService {
	return &DeletedItemService{db: db}
}

// EraseDeletedItems removes for good what users with an open account deleted longer ago than the given time.
// Each kind of item has its own transaction, so a failure in one does not hold up the others.
func (s *DeletedItemService) EraseDeletedItems(ctx context.Context, olderThan time.Duration) (int64, error) {
	expired := deletedBefore(time.Now().Add(-olderThan))
	var total int64
	var failures []error

	for _, erase := range []func(*gorm.DB, queryScope) (int64, error){
		eraseRecords,
		eraseRecurringExpenses,
		eraseTrendReports,
		eraseCategories,
		erasePaymentMethods,
	} {
		var erased int64
		err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) (err error) {
			erased, err = erase(tx, expired)
			return err
		})
		if err != nil {
			failures = append(failures, err)
			continue
		}
		total += erased
	}

	return total, errors.Join(failures...)
}

type queryScope = func(*gorm.DB) *gorm.DB

// deletedBefore leaves out closed accounts, because their items are anonymized instead.
func deletedBefore(cutoff time.Time) queryScope {
	return func(query *gorm.DB) *gorm.DB {
		return query.Unscoped().
			Where("deleted_at < ?", cutoff).
			Where("user_id IN (SELECT users.id FROM users WHERE users.deleted_at IS NULL)")
	}
}

func eraseRecords(tx *gorm.DB, expired queryScope) (int64, error) {
	return eraseRows(tx.Scopes(expired), &models.Record{}, "records")
}

// eraseRecurringExpenses does not touch the records they created, which stay marked as recurring.
func eraseRecurringExpenses(tx *gorm.DB, expired queryScope) (int64, error) {
	return eraseRows(tx.Scopes(expired), &models.RecurringExpense{}, "recurring expenses")
}

func eraseTrendReports(tx *gorm.DB, expired queryScope) (int64, error) {
	var ids []uint
	if err := tx.Model(&models.TrendReport{}).Scopes(expired).Pluck("id", &ids).Error; err != nil {
		return 0, fmt.Errorf("failed to find deleted trend reports: %w", err)
	}
	if len(ids) == 0 {
		return 0, nil
	}
	if err := unlinkTrendReports(tx, "trend_report_id", ids); err != nil {
		return 0, err
	}
	return eraseRows(tx.Unscoped().Where("id IN ?", ids), &models.TrendReport{}, "trend reports")
}

func eraseCategories(tx *gorm.DB, expired queryScope) (int64, error) {
	ids, err := findUnused(tx.Model(&models.Category{}).Scopes(expired), "categories", categoryReferences)
	if err != nil || len(ids) == 0 {
		return 0, err
	}
	if err := unlinkTrendReports(tx, "category_id", ids); err != nil {
		return 0, err
	}
	if err := forgetInGroupSync(tx, categoryReferences, ids); err != nil {
		return 0, err
	}
	return eraseRows(tx.Unscoped().Where("id IN ?", ids), &models.Category{}, "categories")
}

func erasePaymentMethods(tx *gorm.DB, expired queryScope) (int64, error) {
	ids, err := findUnused(tx.Model(&models.PaymentMethod{}).Scopes(expired), "payment_methods", paymentMethodReferences)
	if err != nil || len(ids) == 0 {
		return 0, err
	}
	if err := forgetInGroupSync(tx, paymentMethodReferences, ids); err != nil {
		return 0, err
	}
	return eraseRows(tx.Unscoped().Where("id IN ?", ids), &models.PaymentMethod{}, "payment methods")
}

// findUnused leaves out rows that a more recently deleted record or recurring expense still refers to. A later run takes those.
func findUnused(query *gorm.DB, table string, columns referenceColumns) ([]uint, error) {
	var ids []uint
	if err := query.
		Where(fmt.Sprintf("NOT EXISTS (SELECT 1 FROM records WHERE records.%s = %s.id)", columns.owned, table)).
		Where(fmt.Sprintf("NOT EXISTS (SELECT 1 FROM recurring_expenses WHERE recurring_expenses.%s = %s.id)", columns.owned, table)).
		Pluck("id", &ids).Error; err != nil {
		return nil, fmt.Errorf("failed to find deleted %s: %w", table, err)
	}
	return ids, nil
}

func unlinkTrendReports(tx *gorm.DB, column string, ids []uint) error {
	if err := tx.Where(column+" IN ?", ids).Delete(&models.TrendReportCategory{}).Error; err != nil {
		return fmt.Errorf("failed to unlink trend reports: %w", err)
	}
	return nil
}

// forgetInGroupSync clears the rows from sync settings that are turned off or belong to a deleted group.
func forgetInGroupSync(tx *gorm.DB, columns referenceColumns, ids []uint) error {
	if err := tx.Unscoped().Model(&models.GroupMember{}).
		Where(columns.groupSync+" IN ?", ids).
		UpdateColumn(columns.groupSync, nil).Error; err != nil {
		return fmt.Errorf("failed to clear group sync settings: %w", err)
	}
	return nil
}

func eraseRows(query *gorm.DB, model any, label string) (int64, error) {
	result := query.Delete(model)
	if result.Error != nil {
		return 0, fmt.Errorf("failed to erase %s: %w", label, result.Error)
	}
	return result.RowsAffected, nil
}
