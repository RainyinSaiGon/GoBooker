package model

import "time"

type Booking struct {
	ID          string    `json:"id"`
	ConcertID   string    `json:"concert_id"`
	ConcertName string    `json:"concert_name"`
	Location    string    `json:"location"`
	StartTime   time.Time `json:"start_time"`
	SeatID      string    `json:"seat_id"`
	Row         string    `json:"row"`
	Number      int       `json:"number"`
	CreatedAt   time.Time `json:"created_at"`
}
