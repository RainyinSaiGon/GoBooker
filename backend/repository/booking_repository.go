package repository

import (
	"database/sql"

	"backend/model"
)

type BookingRepository interface {
	CreateBooking(userID, concertID, seatID string) (model.Booking, error)
	GetBookingsByUser(userID string) ([]model.Booking, error)
	CancelBooking(id, userID string) error
}

type bookingRepository struct {
	db *sql.DB
}

func NewBookingRepository(db *sql.DB) BookingRepository {
	return &bookingRepository{db: db}
}

const selectBooking = `
	SELECT b.id, c.id, c.name, c.location, c.start_time, s.id, s.row_label, s.seat_number, b.created_at
	  FROM bookings b
	  JOIN seats s ON s.id = b.seat_id
	  JOIN concerts c ON c.id = s.concert_id
	 WHERE b.cancelled_at IS NULL`

func scanBooking(row interface{ Scan(...any) error }) (model.Booking, error) {
	var b model.Booking
	err := row.Scan(&b.ID, &b.ConcertID, &b.ConcertName, &b.Location, &b.StartTime,
		&b.SeatID, &b.Row, &b.Number, &b.CreatedAt)
	return b, err
}

// CreateBooking books a seat for a concert that has not started. It does not
// check first whether the seat is free: two requests could both pass such a
// check. The unique index on active bookings decides, and the loser gets a
// unique violation. It returns sql.ErrNoRows when there is no such seat to book.
func (r *bookingRepository) CreateBooking(userID, concertID, seatID string) (model.Booking, error) {
	var b model.Booking
	err := withTx(r.db, func(tx *sql.Tx) error {
		var id string
		if err := tx.QueryRow(
			`INSERT INTO bookings (user_id, seat_id)
			 SELECT $1::UUID, s.id
			   FROM seats s JOIN concerts c ON c.id = s.concert_id
			  WHERE s.id = $2 AND c.id = $3 AND c.start_time > now()
			 RETURNING id`,
			userID, seatID, concertID,
		).Scan(&id); err != nil {
			return err
		}
		var err error
		b, err = scanBooking(tx.QueryRow(selectBooking+` AND b.id = $1`, id))
		return err
	})
	return b, err
}

func (r *bookingRepository) GetBookingsByUser(userID string) ([]model.Booking, error) {
	rows, err := r.db.Query(selectBooking+` AND b.user_id = $1 ORDER BY c.start_time, s.row_label, s.seat_number`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	bookings := []model.Booking{}
	for rows.Next() {
		b, err := scanBooking(rows)
		if err != nil {
			return nil, err
		}
		bookings = append(bookings, b)
	}
	return bookings, rows.Err()
}

// CancelBooking frees the seat. Only the booking's owner can cancel it, and
// only before the concert starts.
func (r *bookingRepository) CancelBooking(id, userID string) error {
	return requireOneRow(r.db.Exec(
		`UPDATE bookings SET cancelled_at = now()
		  WHERE id = $1 AND user_id = $2 AND cancelled_at IS NULL
		    AND seat_id IN (SELECT s.id FROM seats s JOIN concerts c ON c.id = s.concert_id WHERE c.start_time > now())`,
		id, userID,
	))
}
