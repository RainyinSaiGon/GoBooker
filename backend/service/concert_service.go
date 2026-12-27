package service

import (
	"database/sql"
	"errors"
	"regexp"
	"strings"

	"backend/model"
	"backend/repository"
)

const (
	MaxRows        = 26 // rows are labelled A to Z
	MaxSeatsPerRow = 50
	maxPageSize    = 100
)

var (
	ErrConcertNotFound    = errors.New("concert not found")
	ErrInvalidConcert     = errors.New("name and location are required")
	ErrInvalidTimes       = errors.New("start_time and end_time are required, and the concert must end after it starts")
	ErrInvalidSeatLayout  = errors.New("rows must be 1 to 26 and seats_per_row 1 to 50")
	ErrConcertChanged     = errors.New("the concert was changed by someone else, reload it and try again")
	ErrConcertHasBookings = errors.New("the concert has current or cancelled bookings, so it cannot be deleted")
)

var uuidRE = regexp.MustCompile(`^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$`)

type ConcertService interface {
	GetAllConcerts(filter model.ConcertFilter, page, size int) ([]model.Concert, int, error)
	GetConcertByID(id string) (model.Concert, error)
	GetSeats(concertID, userID string) ([]model.Seat, error)
	CreateConcert(concert model.Concert, rows, seatsPerRow int) (model.Concert, error)
	DeleteConcert(id string) error
	UpdateConcert(concert model.Concert) (model.Concert, error)
}

type concertService struct {
	repo repository.ConcertRepository
}

func NewConcertService(repo repository.ConcertRepository) ConcertService {
	return &concertService{repo: repo}
}

func (s *concertService) GetAllConcerts(filter model.ConcertFilter, page, size int) ([]model.Concert, int, error) {
	page = max(page, 1)
	if size < 1 {
		size = 10
	}
	size = min(size, maxPageSize)
	filter.Location = strings.TrimSpace(filter.Location)
	filter.Query = strings.TrimSpace(filter.Query)
	return s.repo.GetAllConcerts(filter, size, (page-1)*size)
}

func (s *concertService) GetConcertByID(id string) (model.Concert, error) {
	if !uuidRE.MatchString(id) {
		return model.Concert{}, ErrConcertNotFound
	}
	c, err := s.repo.GetConcertByID(id)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Concert{}, ErrConcertNotFound
	}
	return c, err
}

func (s *concertService) GetSeats(concertID, userID string) ([]model.Seat, error) {
	if _, err := s.GetConcertByID(concertID); err != nil {
		return nil, err
	}
	return s.repo.GetSeats(concertID, userID)
}

func validateConcert(c *model.Concert) error {
	c.Name, c.Location = strings.TrimSpace(c.Name), strings.TrimSpace(c.Location)
	if c.Name == "" || c.Location == "" {
		return ErrInvalidConcert
	}
	if c.StartTime.IsZero() || !c.EndTime.After(c.StartTime) {
		return ErrInvalidTimes
	}
	return nil
}

func (s *concertService) CreateConcert(c model.Concert, rows, seatsPerRow int) (model.Concert, error) {
	if err := validateConcert(&c); err != nil {
		return model.Concert{}, err
	}
	if rows < 1 || rows > MaxRows || seatsPerRow < 1 || seatsPerRow > MaxSeatsPerRow {
		return model.Concert{}, ErrInvalidSeatLayout
	}
	return s.repo.CreateConcert(c, rows, seatsPerRow)
}

func (s *concertService) DeleteConcert(id string) error {
	if !uuidRE.MatchString(id) {
		return ErrConcertNotFound
	}
	err := s.repo.DeleteConcert(id)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		return ErrConcertNotFound
	case repository.IsForeignKeyViolation(err):
		return ErrConcertHasBookings
	}
	return err
}

func (s *concertService) UpdateConcert(c model.Concert) (model.Concert, error) {
	if err := validateConcert(&c); err != nil {
		return model.Concert{}, err
	}
	if _, err := s.GetConcertByID(c.ID); err != nil {
		return model.Concert{}, err
	}
	updated, err := s.repo.UpdateConcert(c)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Concert{}, ErrConcertChanged
	}
	return updated, err
}
