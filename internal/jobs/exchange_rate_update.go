package jobs

import (
	"context"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/emilijan-koteski/monexa/internal/clients"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/services"
)

const (
	exchangeRateFetchTimeout = 30 * time.Second
	exchangeRateAlertSubject = "Monexa: exchange rates were not updated"
	exchangeRateAlertBody    = `The daily exchange rate update failed.

Not updated: %s

Last attempt:
%v

Monexa keeps using the last stored rates and tries again within 24 hours or at the next restart. If this repeats, check EXCHANGE_RATE_API_KEY and the quota at exchangerate-api.com.
`
)

var exchangeRateRetryWaits = []time.Duration{time.Minute, 5 * time.Minute, 30 * time.Minute}

type ExchangeRateUpdateJob struct {
	currencyService *services.CurrencyService
	mailService     *services.MailService
	alertEmail      string
	interval        time.Duration
	stopCh          chan struct{}
}

// NewExchangeRateUpdateJob creates a new exchange rate update job. An empty alertEmail means failures are only logged.
func NewExchangeRateUpdateJob(currencyService *services.CurrencyService, mailService *services.MailService, alertEmail string, interval time.Duration) *ExchangeRateUpdateJob {
	return &ExchangeRateUpdateJob{
		currencyService: currencyService,
		mailService:     mailService,
		alertEmail:      alertEmail,
		interval:        interval,
		stopCh:          make(chan struct{}),
	}
}

func (j *ExchangeRateUpdateJob) Start() {
	go j.run()
}

func (j *ExchangeRateUpdateJob) Stop() {
	close(j.stopCh)
}

func (j *ExchangeRateUpdateJob) run() {
	j.update()

	ticker := time.NewTicker(j.interval)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			j.update()
		case <-j.stopCh:
			return
		}
	}
}

// update fetches the rates of every currency and tries the ones that failed again before it raises an alert.
func (j *ExchangeRateUpdateJob) update() {
	failed, err := j.fetch(types.SupportedCurrencies())

	for _, wait := range exchangeRateRetryWaits {
		if err == nil || errors.Is(err, clients.ErrExchangeRateAPIKeyMissing) {
			break
		}
		log.Printf("🛑 Error!!! Error updating exchange rates, trying again in %s: %v", wait, err)
		if !j.wait(wait) {
			return
		}
		failed, err = j.fetch(failed)
	}

	if err != nil {
		log.Printf("🛑 Error!!! Exchange rates were not updated for %s: %v", joinCurrencies(failed), err)
		j.alert(failed, err)
	}
}

func (j *ExchangeRateUpdateJob) fetch(currencies []types.CurrencyType) ([]types.CurrencyType, error) {
	ctx, cancel := context.WithTimeout(context.Background(), exchangeRateFetchTimeout)
	defer cancel()

	return j.currencyService.FetchAndStoreLatestRates(ctx, currencies)
}

// wait reports false when the job is stopped before the time is up.
func (j *ExchangeRateUpdateJob) wait(duration time.Duration) bool {
	timer := time.NewTimer(duration)
	defer timer.Stop()

	select {
	case <-timer.C:
		return true
	case <-j.stopCh:
		return false
	}
}

func (j *ExchangeRateUpdateJob) alert(failed []types.CurrencyType, cause error) {
	if j.alertEmail == "" {
		return
	}

	body := fmt.Sprintf(exchangeRateAlertBody, joinCurrencies(failed), cause)
	if err := j.mailService.SendText(j.alertEmail, exchangeRateAlertSubject, body); err != nil {
		log.Printf("🛑 Error!!! Error sending the exchange rate alert: %v", err)
	}
}

func joinCurrencies(currencies []types.CurrencyType) string {
	codes := make([]string, len(currencies))
	for i, currency := range currencies {
		codes[i] = string(currency)
	}
	return strings.Join(codes, ", ")
}
