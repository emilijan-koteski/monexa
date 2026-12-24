package jobs

import "time"

const day = 24 * time.Hour

// runDaily runs the task right away and then once a day at the given offset from midnight UTC, until stop is closed.
func runDaily(offset time.Duration, stop <-chan struct{}, task func()) {
	task()

	for {
		timer := time.NewTimer(untilNextDailyRun(time.Now(), offset))
		select {
		case <-timer.C:
			task()
		case <-stop:
			timer.Stop()
			return
		}
	}
}

func untilNextDailyRun(now time.Time, offset time.Duration) time.Duration {
	next := now.UTC().Truncate(day).Add(offset)
	if !next.After(now) {
		next = next.Add(day)
	}
	return next.Sub(now)
}
