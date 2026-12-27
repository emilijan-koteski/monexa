package services

import (
	"fmt"
	"slices"
	"strconv"
	"strings"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// inUserOrder sorts categories or payment methods the way the user arranged them, and by age where they did not.
func inUserOrder(db *gorm.DB) *gorm.DB {
	return db.Order("position, id")
}

// nextPosition puts a new row after everything the user already has.
func nextPosition(db *gorm.DB, model any, userID uint) (int, error) {
	var position int
	if err := db.Model(model).
		Where("user_id = ?", userID).
		Select("coalesce(max(position), 0) + 1").
		Scan(&position).Error; err != nil {
		return 0, fmt.Errorf("failed to find the last position: %w", err)
	}
	return position, nil
}

// saveUserOrder puts the listed rows first, in that order. The user's other rows, such as one just added on another device, follow in the order they had.
// It ignores ids of rows that the user does not have, because another device may have deleted them.
func saveUserOrder(tx *gorm.DB, model any, userID uint, ids []uint) error {
	if err := validateOrder(ids); err != nil {
		return err
	}

	var existing []uint
	if err := tx.Model(model).
		Clauses(clause.Locking{Strength: "NO KEY UPDATE"}).
		Where("user_id = ?", userID).
		Scopes(inUserOrder).
		Pluck("id", &existing).Error; err != nil {
		return fmt.Errorf("failed to read the current order: %w", err)
	}

	ordered := mergeOrder(existing, ids)
	if err := tx.Model(model).
		Where("id IN ?", ordered).
		Update("position", gorm.Expr("array_position(string_to_array(?, ',')::bigint[], id)", joinIDs(ordered))).Error; err != nil {
		return fmt.Errorf("failed to save the order: %w", err)
	}
	return nil
}

func validateOrder(ids []uint) error {
	if len(ids) == 0 {
		return invalidInput("ids are required")
	}
	if len(slices.Compact(slices.Sorted(slices.Values(ids)))) != len(ids) {
		return invalidInput("ids must not repeat")
	}
	return nil
}

func mergeOrder(existing []uint, wanted []uint) []uint {
	isMissing := func(id uint) bool { return !slices.Contains(existing, id) }
	isWanted := func(id uint) bool { return slices.Contains(wanted, id) }
	return slices.Concat(
		slices.DeleteFunc(slices.Clone(wanted), isMissing),
		slices.DeleteFunc(slices.Clone(existing), isWanted),
	)
}

func joinIDs(ids []uint) string {
	texts := make([]string, len(ids))
	for i, id := range ids {
		texts[i] = strconv.FormatUint(uint64(id), 10)
	}
	return strings.Join(texts, ",")
}
