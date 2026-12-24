package services

import (
	"fmt"
	"unicode/utf8"
)

const (
	minPasswordCharacters = 6
	maxPasswordBytes      = 72
)

// validateNewPassword checks a password before it is hashed. The byte limit is bcrypt's own.
func validateNewPassword(password string) error {
	if utf8.RuneCountInString(password) < minPasswordCharacters {
		return invalidInput(fmt.Sprintf("password must be at least %d characters", minPasswordCharacters))
	}
	if len(password) > maxPasswordBytes {
		return invalidInput(fmt.Sprintf("password must be at most %d bytes", maxPasswordBytes))
	}
	return nil
}
