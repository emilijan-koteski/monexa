package jobs

import (
	"context"
	"log"
	"time"

	"github.com/emilijan-koteski/monexa/internal/services"
)

const (
	deletedItemCleanupTimeout = 2 * time.Minute
	deletedItemRetention      = 30 * day
)

type DeletedItemCleanupJob struct {
	deletedItemService *services.DeletedItemService
	interval           time.Duration
	stopCh             chan struct{}
}

func NewDeletedItemCleanupJob(deletedItemService *services.DeletedItemService, interval time.Duration) *DeletedItemCleanupJob {
	return &DeletedItemCleanupJob{
		deletedItemService: deletedItemService,
		interval:           interval,
		stopCh:             make(chan struct{}),
	}
}

func (j *DeletedItemCleanupJob) Start() {
	go j.run()
}

func (j *DeletedItemCleanupJob) Stop() {
	close(j.stopCh)
}

func (j *DeletedItemCleanupJob) run() {
	j.cleanup()

	ticker := time.NewTicker(j.interval)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			j.cleanup()
		case <-j.stopCh:
			return
		}
	}
}

func (j *DeletedItemCleanupJob) cleanup() {
	ctx, cancel := context.WithTimeout(context.Background(), deletedItemCleanupTimeout)
	defer cancel()

	erased, err := j.deletedItemService.EraseDeletedItems(ctx, deletedItemRetention)
	if err != nil {
		log.Printf("🛑 Error!!! Error erasing deleted items: %v", err)
	}
	if erased > 0 {
		log.Printf("Erased %d deleted item(s) for good", erased)
	}
}
