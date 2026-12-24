package middlewares

import (
	"github.com/emilijan-koteski/monexa/internal/handlers/responses"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/labstack/echo/v4"
)

// ActiveSessionMiddleware rejects access tokens whose session has ended, for example by a logout or password change.
// Delegated tokens have no session: they depend on their grant and expire within minutes.
func ActiveSessionMiddleware(sessionService *services.SessionService) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			claims := extractClaims(c)
			if claims != nil && claims.IsDelegated() {
				return next(c)
			}
			if claims == nil || claims.SessionFamily == "" {
				return responses.UnauthorizedWithMessage(c, "session has ended")
			}

			active, err := sessionService.IsFamilyActive(c.Request().Context(), claims.UserID, claims.SessionFamily)
			if err != nil {
				return responses.FailureWithMessage(c, "error checking session")
			}
			if !active {
				return responses.UnauthorizedWithMessage(c, "session has ended")
			}
			return next(c)
		}
	}
}
