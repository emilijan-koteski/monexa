package handlers

import (
	"errors"
	"log"

	"github.com/emilijan-koteski/monexa/internal/handlers/responses"
	"github.com/emilijan-koteski/monexa/internal/middlewares"
	"github.com/emilijan-koteski/monexa/internal/requests"
	"github.com/emilijan-koteski/monexa/internal/services"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"
)

var errNotChallengeOwner = errors.New("challenge belongs to another user")

type challengeHandler struct {
	challengeService *services.ChallengeService
}

func RegisterChallengeHandler(e *echo.Echo, challengeService *services.ChallengeService, restrictedMiddlewares ...echo.MiddlewareFunc) {
	handler := &challengeHandler{challengeService: challengeService}

	r1 := e.Group("/api/v1/challenges")
	r1.Use(middlewares.AuthMiddleware())
	for _, m := range restrictedMiddlewares {
		r1.Use(m)
	}

	r1.GET("", handler.ReadAll)
	r1.GET("/:id", handler.Read)
	r1.POST("", handler.Create)
	r1.PATCH("/:id", handler.Update)
	r1.DELETE("/:id", handler.Delete)
}

// challengeFailure maps challenge service errors to the API envelope, hiding unexpected errors behind a generic message.
func challengeFailure(c echo.Context, operation string, err error) error {
	switch {
	case errors.Is(err, services.ErrInvalidInput):
		return responses.BadRequestWithError(c, err)
	case errors.Is(err, errNotChallengeOwner):
		return responses.Unauthorized(c)
	case errors.Is(err, gorm.ErrRecordNotFound):
		return responses.NotFound(c)
	case errors.Is(err, services.ErrChallengeExists):
		return responses.ConflictWithMessage(c, err.Error())
	}
	log.Printf("challenges: %s failed: %v", operation, err)
	return responses.FailureWithMessage(c, "error "+operation)
}

func (h *challengeHandler) requireOwner(c echo.Context, userID uint, challengeID uint) error {
	isOwner, err := h.challengeService.IsOwner(c.Request().Context(), userID, challengeID)
	if err != nil {
		return err
	}
	if !isOwner {
		return errNotChallengeOwner
	}
	return nil
}

func (h *challengeHandler) ReadAll(c echo.Context) error {
	var req requests.ChallengeReadRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}
	userID, err := currentUserID(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	challenges, err := h.challengeService.GetAll(c.Request().Context(), userID, req)
	if err != nil {
		return challengeFailure(c, "reading challenges", err)
	}
	return responses.SuccessWithData(c, challenges)
}

func (h *challengeHandler) Read(c echo.Context) error {
	challengeID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	var req requests.ChallengeReadRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid query parameters")
	}
	if err := h.requireOwner(c, userID, challengeID); err != nil {
		return challengeFailure(c, "reading challenge", err)
	}
	challenge, err := h.challengeService.GetDetails(c.Request().Context(), userID, challengeID, req)
	if err != nil {
		return challengeFailure(c, "reading challenge", err)
	}
	return responses.SuccessWithData(c, challenge)
}

func (h *challengeHandler) Create(c echo.Context) error {
	var req requests.ChallengeRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}
	userID, err := currentUserID(c)
	if err != nil {
		return responses.BadRequestWithMessage(c, "no logged in user")
	}
	challenge, err := h.challengeService.Create(c.Request().Context(), userID, req)
	if err != nil {
		return challengeFailure(c, "creating challenge", err)
	}
	return responses.CreatedWithData(c, challenge)
}

func (h *challengeHandler) Update(c echo.Context) error {
	challengeID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	var req requests.ChallengeRequest
	if err := c.Bind(&req); err != nil {
		return responses.BadRequestWithMessage(c, "invalid input")
	}
	if err := h.requireOwner(c, userID, challengeID); err != nil {
		return challengeFailure(c, "updating challenge", err)
	}
	challenge, err := h.challengeService.Update(c.Request().Context(), challengeID, req)
	if err != nil {
		return challengeFailure(c, "updating challenge", err)
	}
	return responses.SuccessWithData(c, challenge)
}

func (h *challengeHandler) Delete(c echo.Context) error {
	challengeID, userID, err := ownedItemParams(c)
	if err != nil {
		return responses.BadRequestWithError(c, err)
	}
	if err := h.requireOwner(c, userID, challengeID); err != nil {
		return challengeFailure(c, "deleting challenge", err)
	}
	if err := h.challengeService.Delete(c.Request().Context(), challengeID); err != nil {
		return challengeFailure(c, "deleting challenge", err)
	}
	return responses.Success(c)
}
