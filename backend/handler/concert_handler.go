package handler

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	"backend/middleware"
	"backend/model"
	"backend/service"

	"github.com/gorilla/mux"
)

type ConcertHandler struct {
	svc service.ConcertService
}

func NewConcertHandler(svc service.ConcertService) *ConcertHandler {
	return &ConcertHandler{svc: svc}
}

// ConcertRequest is the payload for create and update. Rows and SeatsPerRow
// are used only on create, Version only on update.
type ConcertRequest struct {
	Name        string    `json:"name"`
	Location    string    `json:"location"`
	StartTime   time.Time `json:"start_time"`
	EndTime     time.Time `json:"end_time"`
	Rows        int       `json:"rows"`
	SeatsPerRow int       `json:"seats_per_row"`
	Version     int       `json:"version"`
}

func (req ConcertRequest) concert() model.Concert {
	return model.Concert{
		Name: req.Name, Location: req.Location,
		StartTime: req.StartTime, EndTime: req.EndTime, Version: req.Version,
	}
}

// PaginatedConcertsResponse is the wrapper for concert queries.
type PaginatedConcertsResponse struct {
	Concerts   []model.Concert `json:"concerts"`
	Total      int             `json:"total"`
	Page       int             `json:"page"`
	Size       int             `json:"size"`
	TotalPages int             `json:"totalPages"`
}

// writeServiceError maps the concert and booking errors to a status code.
// Anything unexpected is logged and hidden from the client.
func writeServiceError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, service.ErrInvalidConcert),
		errors.Is(err, service.ErrInvalidTimes),
		errors.Is(err, service.ErrInvalidSeatLayout):
		writeError(w, http.StatusBadRequest, err.Error())
	case errors.Is(err, service.ErrConcertNotFound),
		errors.Is(err, service.ErrSeatNotBookable),
		errors.Is(err, service.ErrBookingNotFound):
		writeError(w, http.StatusNotFound, err.Error())
	case errors.Is(err, service.ErrSeatTaken),
		errors.Is(err, service.ErrConcertChanged),
		errors.Is(err, service.ErrConcertHasBookings):
		writeError(w, http.StatusConflict, err.Error())
	default:
		log.Printf("internal error: %v", err)
		writeError(w, http.StatusInternalServerError, "Something went wrong")
	}
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodySize)
	if err := json.NewDecoder(r.Body).Decode(dst); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid request payload")
		return false
	}
	return true
}

func (h *ConcertHandler) GetAllConcerts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page, _ := strconv.Atoi(q.Get("page"))
	page = max(page, 1)
	size, _ := strconv.Atoi(q.Get("size"))
	if size < 1 || size > 100 {
		size = 10
	}

	concerts, total, err := h.svc.GetAllConcerts(model.ConcertFilter{
		Location: q.Get("location"),
		Query:    q.Get("query"),
		Upcoming: q.Get("upcoming") == "true",
	}, page, size)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, PaginatedConcertsResponse{
		Concerts: concerts, Total: total, Page: page, Size: size,
		TotalPages: max((total+size-1)/size, 1),
	})
}

func (h *ConcertHandler) GetConcert(w http.ResponseWriter, r *http.Request) {
	concert, err := h.svc.GetConcertByID(mux.Vars(r)["id"])
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, concert)
}

func (h *ConcertHandler) GetSeats(w http.ResponseWriter, r *http.Request) {
	seats, err := h.svc.GetSeats(mux.Vars(r)["id"], middleware.UserID(r))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"seats": seats})
}

func (h *ConcertHandler) CreateConcert(w http.ResponseWriter, r *http.Request) {
	var req ConcertRequest
	if !decodeJSON(w, r, &req) {
		return
	}
	created, err := h.svc.CreateConcert(req.concert(), req.Rows, req.SeatsPerRow)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *ConcertHandler) UpdateConcert(w http.ResponseWriter, r *http.Request) {
	var req ConcertRequest
	if !decodeJSON(w, r, &req) {
		return
	}
	concert := req.concert()
	concert.ID = mux.Vars(r)["id"]
	updated, err := h.svc.UpdateConcert(concert)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *ConcertHandler) DeleteConcert(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.DeleteConcert(mux.Vars(r)["id"]); err != nil {
		writeServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
