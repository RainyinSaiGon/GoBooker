package service

import (
	"database/sql"
	"errors"

	"backend/model"
	"backend/repository"
)

var (
	ErrSeatTaken       = errors.New("that seat is already booked")
	ErrSeatNotBookable = errors.New("no such seat, or the concert has already started")
	ErrBookingNotFound = errors.New("booking not found, or the concert has already started")
)

type BookingService interface {
	BookSeat(userID, concertID, seatID string) (model.Booking, error)
	GetMyBookings(userID string) ([]model.Booking, error)
	CancelBooking(id, userID string) error
}

type bookingService struct {
	repo repository.BookingRepository
}

func NewBookingService(repo repository.BookingRepository) BookingService {
	return &bookingService{repo: repo}
}

func (s *bookingService) BookSeat(userID, concertID, seatID string) (model.Booking, error) {
	if !uuidRE.MatchString(concertID) || !uuidRE.MatchString(seatID) {
		return model.Booking{}, ErrSeatNotBookable
	}
	b, err := s.repo.CreateBooking(userID, concertID, seatID)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		return model.Booking{}, ErrSeatNotBookable
	case repository.IsUniqueViolation(err):
		return model.Booking{}, ErrSeatTaken
	}
	return b, err
}

func (s *bookingService) GetMyBookings(userID string) ([]model.Booking, error) {
	return s.repo.GetBookingsByUser(userID)
}

func (s *bookingService) CancelBooking(id, userID string) error {
	if !uuidRE.MatchString(id) {
		return ErrBookingNotFound
	}
	err := s.repo.CancelBooking(id, userID)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrBookingNotFound
	}
	return err
}
