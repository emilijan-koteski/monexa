package services

import (
	"context"
	"errors"
	"fmt"
	"slices"
	"sort"
	"time"

	"github.com/emilijan-koteski/monexa/internal/clients"
	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/models/types"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var ErrRateUnavailable = errors.New("exchange rate unavailable")

// RateQuote is a conversion rate together with where it came from and when it was fetched.
type RateQuote struct {
	Rate      float64                      `json:"rate"`
	Source    types.ExchangeRateSourceType `json:"source"`
	FetchedAt *time.Time                   `json:"fetchedAt"`
}

type currencyPair struct {
	from types.CurrencyType
	to   types.CurrencyType
}

// rateHistory holds every stored rate of one currency pair, oldest first, with the approximate seeded rates kept apart.
type rateHistory struct {
	fetched  []models.ExchangeRate
	fallback []models.ExchangeRate
}

type rateHistories map[currencyPair]*rateHistory

type rateLookup func(pair currencyPair) (*models.ExchangeRate, error)

type CurrencyService struct {
	db                 *gorm.DB
	exchangeRateClient *clients.ExchangeRateAPIClient
}

func NewCurrencyService(db *gorm.DB, exchangeRateClient *clients.ExchangeRateAPIClient) *CurrencyService {
	return &CurrencyService{
		db:                 db,
		exchangeRateClient: exchangeRateClient,
	}
}

// FetchAndStoreLatestRates updates the rates of the given currencies and returns the ones that failed, so a retry can skip the rest.
func (s *CurrencyService) FetchAndStoreLatestRates(ctx context.Context, baseCurrencies []types.CurrencyType) ([]types.CurrencyType, error) {
	var failed []types.CurrencyType
	var errs []error

	for _, baseCurrency := range baseCurrencies {
		apiRates, err := s.exchangeRateClient.FetchRates(ctx, baseCurrency)
		if err != nil {
			failed = append(failed, baseCurrency)
			errs = append(errs, fmt.Errorf("failed to fetch rates for %s: %w", baseCurrency, err))
			continue
		}

		if err := s.storeRatesForBase(ctx, baseCurrency, apiRates); err != nil {
			failed = append(failed, baseCurrency)
			errs = append(errs, err)
		}
	}

	return failed, errors.Join(errs...)
}

func (s *CurrencyService) storeRatesForBase(ctx context.Context, baseCurrency types.CurrencyType, apiRates map[types.CurrencyType]float64) error {
	fetchedAt := time.Now()
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for targetCurrency, rate := range apiRates {
			if targetCurrency == baseCurrency || rate == 0 {
				continue
			}

			exchangeRate := models.ExchangeRate{
				FromCurrency: targetCurrency,
				ToCurrency:   baseCurrency,
				Rate:         1.0 / rate,
				Source:       types.ExchangeRateApi,
				FetchedAt:    fetchedAt,
			}

			if err := tx.Create(&exchangeRate).Error; err != nil {
				return fmt.Errorf("failed to store rate %s->%s: %w", targetCurrency, baseCurrency, err)
			}
		}
		return nil
	})
}

// GetRate returns the rate for converting from one currency to another on a date, going through EUR when no direct pair is stored.
func (s *CurrencyService) GetRate(ctx context.Context, date time.Time, fromCurrency, toCurrency types.CurrencyType) (RateQuote, error) {
	return quoteRate(fromCurrency, toCurrency, func(pair currencyPair) (*models.ExchangeRate, error) {
		return s.findHistoricalRate(ctx, date, pair)
	})
}

func quoteRate(fromCurrency, toCurrency types.CurrencyType, findRate rateLookup) (RateQuote, error) {
	if fromCurrency == toCurrency {
		return RateQuote{Rate: 1, Source: types.Identity}, nil
	}

	direct, err := findRate(currencyPair{from: fromCurrency, to: toCurrency})
	if err == nil {
		return RateQuote{Rate: direct.Rate, Source: direct.Source, FetchedAt: &direct.FetchedAt}, nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return RateQuote{}, err
	}

	if fromCurrency == types.Euro || toCurrency == types.Euro {
		return RateQuote{}, ErrRateUnavailable
	}
	toEuro, err := findRate(currencyPair{from: fromCurrency, to: types.Euro})
	if err != nil {
		return RateQuote{}, rateLookupError(err)
	}
	fromEuro, err := findRate(currencyPair{from: types.Euro, to: toCurrency})
	if err != nil {
		return RateQuote{}, rateLookupError(err)
	}

	source := types.ExchangeRateApi
	if toEuro.Source == types.Fallback || fromEuro.Source == types.Fallback {
		source = types.Fallback
	}
	fetchedAt := toEuro.FetchedAt
	if fromEuro.FetchedAt.Before(fetchedAt) {
		fetchedAt = fromEuro.FetchedAt
	}
	return RateQuote{Rate: toEuro.Rate * fromEuro.Rate, Source: source, FetchedAt: &fetchedAt}, nil
}

func rateLookupError(err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return ErrRateUnavailable
	}
	return err
}

// findHistoricalRate returns the rate fetched on the date's day, or else the one fetched closest to that day in either direction.
// Rates from the exchange-rate API win over the approximate fallback rates seeded by migrations.
func (s *CurrencyService) findHistoricalRate(ctx context.Context, date time.Time, pair currencyPair) (*models.ExchangeRate, error) {
	var rate models.ExchangeRate
	err := s.db.WithContext(ctx).
		Where("from_currency = ? AND to_currency = ?", pair.from, pair.to).
		Order(clause.OrderBy{Expression: clause.Expr{
			SQL:                "source = ? ASC, abs(extract(epoch from (fetched_at - ?::timestamptz))) ASC, fetched_at DESC",
			Vars:               []any{types.Fallback, utils.NoonUTC(date)},
			WithoutParentheses: true,
		}}).
		Take(&rate).
		Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, err
		}
		return nil, fmt.Errorf("failed to fetch historical rate: %w", err)
	}
	return &rate, nil
}

// GetHistoricalRatesForRecords returns the rate to the target currency for every day and currency among the records.
// It picks the same rates as GetRate, but reads each currency pair from the database only once.
func (s *CurrencyService) GetHistoricalRatesForRecords(ctx context.Context, records []models.Record, targetCurrency types.CurrencyType) (map[string]float64, error) {
	ratesMap := make(map[string]float64)
	histories := make(rateHistories)

	for _, record := range records {
		if record.Currency == targetCurrency {
			continue
		}

		day := record.Date.Format("2006-01-02")
		rateKey := fmt.Sprintf("%s_%s_%s", day, record.Currency, targetCurrency)
		if _, exists := ratesMap[rateKey]; exists {
			continue
		}

		quote, err := quoteRate(record.Currency, targetCurrency, func(pair currencyPair) (*models.ExchangeRate, error) {
			history, err := s.loadRateHistoryOnce(ctx, histories, pair)
			if err != nil {
				return nil, err
			}
			return history.closestTo(utils.NoonUTC(record.Date))
		})
		if err != nil {
			return nil, fmt.Errorf("failed to get rate for %s->%s on %s: %w", record.Currency, targetCurrency, day, err)
		}
		ratesMap[rateKey] = quote.Rate
	}

	return ratesMap, nil
}

// ConvertRecords returns copies of the records with their amounts in one currency, at the rate of each record's day.
func (s *CurrencyService) ConvertRecords(ctx context.Context, records []models.Record, target types.CurrencyType) ([]models.Record, error) {
	rates, err := s.GetHistoricalRatesForRecords(ctx, records, target)
	if err != nil {
		return nil, fmt.Errorf("failed to get historical exchange rates: %w", err)
	}
	converted := slices.Clone(records)
	for i, record := range converted {
		if record.Currency == target {
			continue
		}
		day := record.Date.Format("2006-01-02")
		rate, exists := rates[fmt.Sprintf("%s_%s_%s", day, record.Currency, target)]
		if !exists {
			return nil, fmt.Errorf("no rate found for %s->%s on %s", record.Currency, target, day)
		}
		converted[i].Amount *= rate
		converted[i].Currency = target
	}
	return converted, nil
}

func (s *CurrencyService) loadRateHistoryOnce(ctx context.Context, histories rateHistories, pair currencyPair) (*rateHistory, error) {
	if history, loaded := histories[pair]; loaded {
		return history, nil
	}

	var rates []models.ExchangeRate
	if err := s.db.WithContext(ctx).
		Select("rate", "source", "fetched_at").
		Where("from_currency = ? AND to_currency = ?", pair.from, pair.to).
		Order("fetched_at ASC").
		Find(&rates).Error; err != nil {
		return nil, fmt.Errorf("failed to load historical rates: %w", err)
	}

	history := &rateHistory{}
	for _, rate := range rates {
		if rate.Source == types.Fallback {
			history.fallback = append(history.fallback, rate)
		} else {
			history.fetched = append(history.fetched, rate)
		}
	}
	histories[pair] = history
	return history, nil
}

// closestTo applies the same preference as findHistoricalRate to the loaded rates.
func (h *rateHistory) closestTo(moment time.Time) (*models.ExchangeRate, error) {
	rates := h.fetched
	if len(rates) == 0 {
		rates = h.fallback
	}
	if len(rates) == 0 {
		return nil, gorm.ErrRecordNotFound
	}

	next := sort.Search(len(rates), func(i int) bool { return !rates[i].FetchedAt.Before(moment) })
	if next == len(rates) {
		return &rates[next-1], nil
	}
	if next > 0 && moment.Sub(rates[next-1].FetchedAt) < rates[next].FetchedAt.Sub(moment) {
		return &rates[next-1], nil
	}
	return &rates[next], nil
}
