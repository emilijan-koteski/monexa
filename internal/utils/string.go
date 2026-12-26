package utils

func NilIfEmpty(s *string) *string {
	if s == nil || *s == "" {
		return nil
	}
	return s
}

func EmptyIfNil(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
