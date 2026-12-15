package services

import "errors"

// ErrInvalidInput matches every error a caller can fix by changing the request, so handlers answer it with 400.
var ErrInvalidInput = errors.New("invalid input")

type inputError struct {
	reason string
}

func (e *inputError) Error() string {
	return e.reason
}

func (e *inputError) Is(target error) bool {
	return target == ErrInvalidInput
}

func invalidInput(reason string) error {
	return &inputError{reason: reason}
}
