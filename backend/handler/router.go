package handler

import (
	"net/http"

	"backend/middleware"

	"github.com/gorilla/mux"
)

// RegisterUserRoutes registers user CRUD handlers under the assumed prefix ("/users")
func RegisterUserRoutes(r *mux.Router, u *UserHandler) {
	r.HandleFunc("", u.GetAllUsers).Methods(http.MethodGet)
	r.HandleFunc("", u.CreateUser).Methods(http.MethodPost)
	r.HandleFunc("/{id}", u.GetUser).Methods(http.MethodGet)
	r.HandleFunc("/{id}", u.UpdateUser).Methods(http.MethodPut)
	r.HandleFunc("/{id}", u.DeleteUser).Methods(http.MethodDelete)
}

// RegisterAuthRoutes registers authentication handlers under the assumed prefix ("/auth")
func RegisterAuthRoutes(r *mux.Router, a *AuthHandler) {
	r.HandleFunc("/login", a.Login).Methods(http.MethodPost)
	r.HandleFunc("/refresh", a.Refresh).Methods(http.MethodPost)
	r.HandleFunc("/logout", a.Logout).Methods(http.MethodPost)
}

// RegisterConcertRoutes registers concert handlers under the assumed prefix
// ("/concerts"). Everyone signed in can browse and book; only admins can change concerts.
func RegisterConcertRoutes(r *mux.Router, c *ConcertHandler, b *BookingHandler) {
	r.HandleFunc("", c.GetAllConcerts).Methods(http.MethodGet)
	r.HandleFunc("/{id}", c.GetConcert).Methods(http.MethodGet)
	r.HandleFunc("/{id}/seats", c.GetSeats).Methods(http.MethodGet)
	r.HandleFunc("/{id}/bookings", b.BookSeat).Methods(http.MethodPost)

	r.HandleFunc("", middleware.AdminOnly(c.CreateConcert)).Methods(http.MethodPost)
	r.HandleFunc("/{id}", middleware.AdminOnly(c.UpdateConcert)).Methods(http.MethodPut)
	r.HandleFunc("/{id}", middleware.AdminOnly(c.DeleteConcert)).Methods(http.MethodDelete)
}

// RegisterBookingRoutes registers the signed-in user's bookings under the assumed prefix ("/bookings")
func RegisterBookingRoutes(r *mux.Router, b *BookingHandler) {
	r.HandleFunc("", b.GetMyBookings).Methods(http.MethodGet)
	r.HandleFunc("/{id}", b.CancelBooking).Methods(http.MethodDelete)
}
