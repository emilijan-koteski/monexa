package routes

import (
	"github.com/emilijan-koteski/monexa/internal/handlers"
	"github.com/emilijan-koteski/monexa/internal/middlewares"
	"github.com/emilijan-koteski/monexa/internal/server"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/emilijan-koteski/monexa/internal/token"
	"github.com/labstack/echo/v4"
)

type Deps struct {
	HealthService             *services.HealthService
	UserService               *services.UserService
	TokenMaker                *token.JWTMaker
	SessionService            *services.SessionService
	LegalDocumentService      *services.LegalDocumentService
	ExportService             *services.ExportService
	RecordService             *services.RecordService
	RecurringExpenseService   *services.RecurringExpenseService
	PaymentMethodService      *services.PaymentMethodService
	CategoryService           *services.CategoryService
	PlaceService              *services.PlaceService
	SettingService            *services.SettingService
	TrendReportService        *services.TrendReportService
	BudgetService             *services.BudgetService
	ChallengeService          *services.ChallengeService
	CurrencyService           *services.CurrencyService
	GroupService              *services.GroupService
	GroupExpenseService       *services.GroupExpenseService
	OAuthGrantService         *services.OAuthGrantService
	OAuthClientService        *services.OAuthClientService
	OAuthAuthorizationService *services.OAuthAuthorizationService
	OAuthTokenService         *services.OAuthTokenService
	AccessTokenService        *services.AccessTokenService
	OAuthConfig               *server.OAuthConfig
	FrontendURL               string
	LegalComplianceEnabled    bool
	RestrictedMiddlewares     []echo.MiddlewareFunc
}

// Register mounts every HTTP handler on e. The legal document routes need LegalComplianceEnabled
// and the OAuth, consent and access token routes need a non-nil OAuthConfig.
func Register(e *echo.Echo, deps Deps) {
	requireActiveSession := middlewares.ActiveSessionMiddleware(deps.SessionService)
	restrictedMiddlewares := append([]echo.MiddlewareFunc{requireActiveSession}, deps.RestrictedMiddlewares...)

	handlers.RegisterHealthHandler(e, deps.HealthService)
	handlers.RegisterAuthHandler(e, deps.UserService, deps.TokenMaker, deps.SessionService, deps.LegalDocumentService, deps.OAuthGrantService, requireActiveSession)
	handlers.RegisterUserHandler(e, deps.UserService, deps.ExportService, restrictedMiddlewares...)
	handlers.RegisterRecordHandler(e, deps.RecordService, restrictedMiddlewares...)
	handlers.RegisterRecurringExpenseHandler(e, deps.RecurringExpenseService, restrictedMiddlewares...)
	handlers.RegisterPaymentMethodHandler(e, deps.PaymentMethodService, restrictedMiddlewares...)
	handlers.RegisterCategoryHandler(e, deps.CategoryService, restrictedMiddlewares...)
	handlers.RegisterPlaceHandler(e, deps.PlaceService, restrictedMiddlewares...)
	handlers.RegisterSettingHandler(e, deps.SettingService, restrictedMiddlewares...)
	handlers.RegisterTrendReportHandler(e, deps.TrendReportService, restrictedMiddlewares...)
	handlers.RegisterBudgetHandler(e, deps.BudgetService, restrictedMiddlewares...)
	handlers.RegisterChallengeHandler(e, deps.ChallengeService, restrictedMiddlewares...)
	handlers.RegisterExchangeRateHandler(e, deps.CurrencyService, restrictedMiddlewares...)
	handlers.RegisterGroupHandler(e, deps.GroupService, restrictedMiddlewares...)
	handlers.RegisterGroupExpenseHandler(e, deps.GroupService, deps.GroupExpenseService, restrictedMiddlewares...)
	if deps.LegalComplianceEnabled {
		handlers.RegisterLegalDocumentHandler(e, deps.LegalDocumentService, requireActiveSession)
	}
	if deps.OAuthConfig != nil {
		handlers.RegisterOAuthHandler(e, deps.OAuthConfig, deps.FrontendURL, deps.OAuthClientService, deps.OAuthAuthorizationService, deps.OAuthTokenService)
		handlers.RegisterOAuthConsentHandler(e, deps.OAuthAuthorizationService, deps.OAuthGrantService, restrictedMiddlewares...)
		handlers.RegisterAccessTokenHandler(e, deps.AccessTokenService, restrictedMiddlewares...)
	}
}
