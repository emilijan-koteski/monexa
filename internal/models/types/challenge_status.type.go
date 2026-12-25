package types

type ChallengeStatusType string

const (
	ChallengeOK      ChallengeStatusType = "OK"
	ChallengeReached ChallengeStatusType = "REACHED"
	ChallengeOver    ChallengeStatusType = "OVER"
)
