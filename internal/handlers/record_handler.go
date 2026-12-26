package handlers

import (
	"errors"
	"fmt"
	"strconv"

	"github.com/emilijan-koteski/monexa/internal/handlers/responses"
	"github.com/emilijan-koteski/monexa/internal/middlewares"
	"github.com/emilijan-koteski/monexa/internal/models"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

const managedRecordMessage = "this record is synced from a shared group: change its amount, currency or date in the group, or turn off syncing there first"

type recordHandler struct {
	recordService *services.RecordService
}

func RegisterRecordHandler(e *echo.Echo, recordService *services.RecordService, restrictedMiddlewares ...echo.MiddlewareFunc) {
	handler := &recordHandler{recordService: recordService}

	v1 := e.Group("/api/v1/records")

	r1 := v1.Group("")
	r1.Use(middlewares.AuthMiddleware())
	for _, m := range restrictedMiddlewares {
		r1.Use(m)
	}

	r1.GET("/:id", handler.Read)
	r1.GET("", handler.ReadAll)
	r1.GET("/summary", handler.GetSummary)
	r1.GET("/suggestions", handler.GetSuggestions)
	r1.GET("/usual", handler.GetUsual)
	r1.POST("", handler.Create)
	r1.PATCH("/:id", handler.Update)
	r1.DELETE("/:id", handler.Delete)
}

func (h *recordHandler) Read(c echo.Context) error {
	id, err := utils.ParseIDParam(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	isOwner, err := h.recordService.IsOwner(c.Request().Context(), claims.UserID, id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return responses.NotFound(c)
		}
		return responses.FailureWithError(c, err)
	}
	if !isOwner {
		return responses.Unauthorized(c)
	}

	record, err := h.recordService.GetByExample(c.Request().Context(), models.Record{ID: id})
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error reading record: %w", err))
	}

	return responses.SuccessWithData(c, record)
}

func (h *recordHandler) ReadAll(c echo.Context) error {
	var filter requests.RecordFilterRequest

	if err := c.Bind(&filter); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	filter.UserID = &claims.UserID

	records, err := h.recordService.GetAll(c.Request().Context(), filter)
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error reading records: %w", err))
	}

	return responses.SuccessWithData(c, records)
}

func (h *recordHandler) Create(c echo.Context) error {
	req := requests.RecordRequest{}
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	req.UserID = &claims.UserID

	record, err := h.recordService.Create(c.Request().Context(), req)
	if err != nil {
		if errors.Is(err, services.ErrReferenceNotFound) {
			return responses.BadRequestWithError(c, err)
		}
		if errors.Is(err, services.ErrInvalidInput) {
			return responses.BadRequestWithError(c, err)
		}
		return responses.FailureWithError(c, fmt.Errorf("error creating record: %w", err))
	}

	return responses.SuccessWithData(c, record)
}

func (h *recordHandler) Update(c echo.Context) error {
	req := requests.RecordRequest{}
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}

	id, err := utils.ParseIDParam(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	req.ID = &id

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	req.UserID = &claims.UserID

	isOwner, err := h.recordService.IsOwner(c.Request().Context(), *req.UserID, *req.ID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return responses.NotFound(c)
		}
		return responses.FailureWithError(c, err)
	}
	if !isOwner {
		return responses.Unauthorized(c)
	}

	record, err := h.recordService.Update(c.Request().Context(), req)
	if err != nil {
		if errors.Is(err, services.ErrReferenceNotFound) {
			return responses.BadRequestWithError(c, err)
		}
		if errors.Is(err, services.ErrRecordManagedByGroup) {
			return responses.ConflictWithMessage(c, managedRecordMessage)
		}
		if errors.Is(err, services.ErrInvalidInput) {
			return responses.BadRequestWithError(c, err)
		}
		return responses.FailureWithError(c, fmt.Errorf("error updating record: %w", err))
	}

	return responses.SuccessWithData(c, record)
}

func (h *recordHandler) Delete(c echo.Context) error {
	id, err := utils.ParseIDParam(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	isOwner, err := h.recordService.IsOwner(c.Request().Context(), claims.UserID, id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return responses.NotFound(c)
		}
		return responses.FailureWithError(c, err)
	}
	if !isOwner {
		return responses.Unauthorized(c)
	}

	err = h.recordService.Delete(c.Request().Context(), id)
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error deleting record: %w", err))
	}

	return responses.Success(c)
}

func (h *recordHandler) GetSummary(c echo.Context) error {
	var filter requests.RecordFilterRequest
	if err := c.Bind(&filter); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	filter.UserID = &claims.UserID

	summary, err := h.recordService.GetSummary(c.Request().Context(), filter)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return responses.NotFound(c)
		}
		return responses.FailureWithError(c, fmt.Errorf("error calculating summary: %w", err))
	}

	return responses.SuccessWithData(c, summary)
}

func (h *recordHandler) GetSuggestions(c echo.Context) error {
	categoryID, err := strconv.ParseUint(c.QueryParam("categoryId"), 10, 32)
	if err != nil || categoryID == 0 {
		return responses.BadRequestWithMessage(c, "invalid categoryId")
	}

	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	suggestions, err := h.recordService.GetSuggestions(c.Request().Context(), claims.UserID, uint(categoryID))
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error fetching suggestions: %w", err))
	}

	return responses.SuccessWithData(c, suggestions)
}

func (h *recordHandler) GetUsual(c echo.Context) error {
	claims, err := middlewares.GetUserClaims(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}

	usual, err := h.recordService.GetUsual(c.Request().Context(), claims.UserID)
	if err != nil {
		return responses.FailureWithError(c, fmt.Errorf("error fetching usual records: %w", err))
	}

	return responses.SuccessWithData(c, usual)
}
