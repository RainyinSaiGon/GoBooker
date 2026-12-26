package handler

import (
	"net/http"

	"backend/middleware"
	"backend/service"

	"github.com/gorilla/mux"
)

type BookingHandler struct {
	svc service.BookingService
}

func NewBookingHandler(svc service.BookingService) *BookingHandler {
	return &BookingHandler{svc: svc}
}

func (h *BookingHandler) BookSeat(w http.ResponseWriter, r *http.Request) {
	var req struct {
		SeatID string `json:"seat_id"`
	}
	if !decodeJSON(w, r, &req) {
		return
	}
	booking, err := h.svc.BookSeat(middleware.UserID(r), mux.Vars(r)["id"], req.SeatID)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, booking)
}

func (h *BookingHandler) GetMyBookings(w http.ResponseWriter, r *http.Request) {
	bookings, err := h.svc.GetMyBookings(middleware.UserID(r))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"bookings": bookings})
}

func (h *BookingHandler) CancelBooking(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.CancelBooking(mux.Vars(r)["id"], middleware.UserID(r)); err != nil {
		writeServiceError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
