package handlers

import (
	"errors"
	"log"

	"github.com/emilijan-koteski/monexa/internal/handlers/responses"
	"github.com/emilijan-koteski/monexa/internal/middlewares"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/emilijan-koteski/monexa/internal/utils"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

var errNotBudgetOwner = errors.New("budget belongs to another user")

type budgetHandler struct {
	budgetService *services.BudgetService
}

func RegisterBudgetHandler(e *echo.Echo, budgetService *services.BudgetService, restrictedMiddlewares ...echo.MiddlewareFunc) {
	handler := &budgetHandler{budgetService: budgetService}

	r1 := e.Group("/api/v1/budgets")
	r1.Use(middlewares.AuthMiddleware())
	for _, m := range restrictedMiddlewares {
		r1.Use(m)
	}

	r1.GET("", handler.ReadAll)
	r1.GET("/suggestion", handler.Suggest)
	r1.GET("/:id", handler.Read)
	r1.POST("", handler.Create)
	r1.PATCH("/:id", handler.Update)
	r1.DELETE("/:id", handler.Delete)
}

// budgetFailure maps budget service errors to the API envelope, hiding unexpected errors behind a generic message.
func budgetFailure(c echo.Context, operation string, err error) error {
	switch {
	case errors.Is(err, services.ErrInvalidInput):
		return responses.BadRequestWithError(c, err)
	case errors.Is(err, errNotBudgetOwner):
		return responses.Unauthorized(c)
	case errors.Is(err, gorm.ErrRecordNotFound):
		return responses.NotFound(c)
	case errors.Is(err, services.ErrBudgetExists):
		return responses.ConflictWithMessage(c, err.Error())
	}
	log.Printf("budgets: %s failed: %v", operation, err)
	return responses.FailureWithMessage(c, "error "+operation)
}

// ownedItemParams reads the ID in the path and the user who asks for that item.
func ownedItemParams(c echo.Context) (uint, uint, error) {
	itemID, err := utils.ParseIDParam(c)
	if err != nil {
		return 0, 0, err
	}
	userID, err := currentUserID(c)
	if err != nil {
		return 0, 0, err
	}
	return itemID, userID, nil
}

func (h *budgetHandler) requireOwner(c echo.Context, userID uint, budgetID uint) error {
	isOwner, err := h.budgetService.IsOwner(c.Request().Context(), userID, budgetID)
	if err != nil {
		return err
	}
	if !isOwner {
		return errNotBudgetOwner
	}
	return nil
}

func (h *budgetHandler) ReadAll(c echo.Context) error {
	var req requests.BudgetListRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}
	userID, err := currentUserID(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	budgets, err := h.budgetService.GetAll(c.Request().Context(), userID, req)
	if err != nil {
		return budgetFailure(c, "reading budgets", err)
	}
	return responses.SuccessWithData(c, budgets)
}

func (h *budgetHandler) Suggest(c echo.Context) error {
	var req requests.BudgetSuggestionRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}
	userID, err := currentUserID(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	suggestion, err := h.budgetService.Suggest(c.Request().Context(), userID, req)
	if err != nil {
		return budgetFailure(c, "suggesting a budget", err)
	}
	return responses.SuccessWithData(c, suggestion)
}

func (h *budgetHandler) Read(c echo.Context) error {
	budgetID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	var req requests.BudgetDetailsRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}
	if err := h.requireOwner(c, userID, budgetID); err != nil {
		return budgetFailure(c, "reading budget", err)
	}
	budget, err := h.budgetService.GetDetails(c.Request().Context(), userID, budgetID, req)
	if err != nil {
		return budgetFailure(c, "reading budget", err)
	}
	return responses.SuccessWithData(c, budget)
}

func (h *budgetHandler) Create(c echo.Context) error {
	var req requests.BudgetRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}
	userID, err := currentUserID(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	budget, err := h.budgetService.Create(c.Request().Context(), userID, req)
	if err != nil {
		return budgetFailure(c, "creating budget", err)
	}
	return responses.CreatedWithData(c, budget)
}

func (h *budgetHandler) Update(c echo.Context) error {
	budgetID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	var req requests.BudgetRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}
	if err := h.requireOwner(c, userID, budgetID); err != nil {
		return budgetFailure(c, "updating budget", err)
	}
	budget, err := h.budgetService.Update(c.Request().Context(), userID, budgetID, req)
	if err != nil {
		return budgetFailure(c, "updating budget", err)
	}
	return responses.SuccessWithData(c, budget)
}

func (h *budgetHandler) Delete(c echo.Context) error {
	budgetID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	if err := h.requireOwner(c, userID, budgetID); err != nil {
		return budgetFailure(c, "deleting budget", err)
	}
	if err := h.budgetService.Delete(c.Request().Context(), userID, budgetID); err != nil {
		return budgetFailure(c, "deleting budget", err)
	}
	return responses.Success(c)
}
