package handlers

import (
	"fmt"

	"github.com/emilijan-koteski/monexa/internal/handlers/responses"
	"github.com/emilijan-koteski/monexa/internal/middlewares"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/labstack/echo/v4"
)

type placeHandler struct {
	placeService *services.PlaceService
}

func RegisterPlaceHandler(e *echo.Echo, placeService *services.PlaceService, restrictedMiddlewares ...echo.MiddlewareFunc) {
	handler := &placeHandler{placeService: placeService}

	v1 := e.Group("/api/v1/places")

	r1 := v1.Group("")
	r1.Use(middlewares.AuthMiddleware())
	for _, m := range restrictedMiddlewares {
		r1.Use(m)
	}

	r1.GET("", handler.ReadAll)
	r1.GET("/statistics", handler.GetStatistics)
}

func (h *placeHandler) ReadAll(c echo.Context) error {
	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	places, err := h.placeService.GetAll(c.Request().Context(), claims.UserID)
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error reading places: %w", err))
	}

	return responses.SuccessWithData(c, places)
}

func (h *placeHandler) GetStatistics(c echo.Context) error {
	var filter requests.RecordFilterRequest
	if err := c.Bind(&filter); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	filter.UserID = &claims.UserID

	statistics, err := h.placeService.GetStatistics(c.Request().Context(), filter)
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error calculating place statistics: %w", err))
	}

	return responses.SuccessWithData(c, statistics)
}
