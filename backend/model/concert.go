package model

import "time"

// ConcertFilter applies to both the result count and the requested page.
type ConcertFilter struct {
	Location string
	Query    string
	Upcoming bool
}

type Concert struct {
	ID             string    `json:"id"`
	Name           string    `json:"name"`
	Location       string    `json:"location"`
	StartTime      time.Time `json:"start_time"`
	EndTime        time.Time `json:"end_time"`
	TotalSeats     int       `json:"total_seats"`
	AvailableSeats int       `json:"available_seats"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
	Version        int       `json:"version"`
}

// Seat is one seat of a concert, as seen by the user who asks for it.
type Seat struct {
	ID     string `json:"id"`
	Row    string `json:"row"`
	Number int    `json:"number"`
	Booked bool   `json:"booked"`
	Mine   bool   `json:"mine"`
}
