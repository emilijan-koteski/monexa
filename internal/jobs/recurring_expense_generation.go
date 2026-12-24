package jobs

import (
	"context"
	"log"
	"time"

	"github.com/emilijan-koteski/monexa/internal/services"
)

const recurringExpenseGenerationOffset = 5 * time.Minute

type RecurringExpenseGenerationJob struct {
	recurringExpenseService *services.RecurringExpenseService
	stopCh                  chan struct{}
}

func NewRecurringExpenseGenerationJob(recurringExpenseService *services.RecurringExpenseService) *RecurringExpenseGenerationJob {
	return &RecurringExpenseGenerationJob{
		recurringExpenseService: recurringExpenseService,
		stopCh:                  make(chan struct{}),
	}
}

func (j *RecurringExpenseGenerationJob) Start() {
	go runDaily(recurringExpenseGenerationOffset, j.stopCh, j.generate)
}

func (j *RecurringExpenseGenerationJob) Stop() {
	close(j.stopCh)
}

func (j *RecurringExpenseGenerationJob) generate() {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	dueExpenses, err := j.recurringExpenseService.GetDueRecurringExpenses(ctx)
	if err != nil {
		log.Printf("🛑 Error!!! Error fetching due recurring expenses: %v", err)
		return
	}

	generatedCount := 0
	for _, recurringExpense := range dueExpenses {
		count, err := j.recurringExpenseService.GenerateDueRecords(ctx, recurringExpense.ID)
		if err != nil {
			log.Printf("🛑 Error!!! Error generating records for recurring expense %d: %v", recurringExpense.ID, err)
			continue
		}
		generatedCount += count
	}

	if generatedCount > 0 {
		log.Printf("Generated %d record(s) from recurring expenses", generatedCount)
	}
}
