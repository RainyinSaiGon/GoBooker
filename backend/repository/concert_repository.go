package repository

import (
	"database/sql"

	"backend/model"
)

type ConcertRepository interface {
	GetAllConcerts(f model.ConcertFilter, limit, offset int) ([]model.Concert, int, error)
	GetConcertByID(id string) (model.Concert, error)
	GetSeats(concertID, userID string) ([]model.Seat, error)
	CreateConcert(concert model.Concert, rows, seatsPerRow int) (model.Concert, error)
	DeleteConcert(id string) error
	UpdateConcert(concert model.Concert) (model.Concert, error)
}

type concertRepository struct {
	db *sql.DB
}

func NewConcertRepository(db *sql.DB) ConcertRepository {
	return &concertRepository{db: db}
}

const selectConcert = `
	SELECT c.id, c.name, c.location, c.start_time, c.end_time, c.created_at, c.updated_at, c.version,
	       (SELECT COUNT(*) FROM seats s WHERE s.concert_id = c.id),
	       (SELECT COUNT(*) FROM seats s WHERE s.concert_id = c.id AND NOT EXISTS (
	           SELECT 1 FROM bookings b WHERE b.seat_id = s.id AND b.cancelled_at IS NULL))
	  FROM concerts c`

func scanConcert(row interface{ Scan(...any) error }) (model.Concert, error) {
	var c model.Concert
	err := row.Scan(&c.ID, &c.Name, &c.Location, &c.StartTime, &c.EndTime,
		&c.CreatedAt, &c.UpdatedAt, &c.Version, &c.TotalSeats, &c.AvailableSeats)
	return c, err
}

// GetAllConcerts returns one page of concerts, soonest first, and the total
// number that match. The zero filter retains the full catalog.
func (r *concertRepository) GetAllConcerts(f model.ConcertFilter, limit, offset int) ([]model.Concert, int, error) {
	const filter = ` WHERE ($1::TEXT = '' OR c.location ILIKE '%' || $1::TEXT || '%')
        AND ($2::TEXT = '' OR c.name ILIKE '%' || $2::TEXT || '%' OR c.location ILIKE '%' || $2::TEXT || '%')
        AND (NOT $3::BOOL OR c.start_time > now())`

	var total int
	if err := r.db.QueryRow(`SELECT COUNT(*) FROM concerts c`+filter, f.Location, f.Query, f.Upcoming).Scan(&total); err != nil {
		return nil, 0, err
	}

	rows, err := r.db.Query(selectConcert+filter+` ORDER BY c.start_time, c.id LIMIT $4 OFFSET $5`, f.Location, f.Query, f.Upcoming, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	concerts := []model.Concert{}
	for rows.Next() {
		c, err := scanConcert(rows)
		if err != nil {
			return nil, 0, err
		}
		concerts = append(concerts, c)
	}
	return concerts, total, rows.Err()
}

func (r *concertRepository) GetConcertByID(id string) (model.Concert, error) {
	return scanConcert(r.db.QueryRow(selectConcert+` WHERE c.id = $1`, id))
}

func (r *concertRepository) GetSeats(concertID, userID string) ([]model.Seat, error) {
	rows, err := r.db.Query(
		`SELECT s.id, s.row_label, s.seat_number, b.id IS NOT NULL, COALESCE(b.user_id = $2, false)
		   FROM seats s
		   LEFT JOIN bookings b ON b.seat_id = s.id AND b.cancelled_at IS NULL
		  WHERE s.concert_id = $1
		  ORDER BY s.row_label, s.seat_number`,
		concertID, userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	seats := []model.Seat{}
	for rows.Next() {
		var s model.Seat
		if err := rows.Scan(&s.ID, &s.Row, &s.Number, &s.Booked, &s.Mine); err != nil {
			return nil, err
		}
		seats = append(seats, s)
	}
	return seats, rows.Err()
}

// CreateConcert stores the concert and its seats (rows A, B, C...) in one
// transaction, so a concert never exists without its seats.
func (r *concertRepository) CreateConcert(c model.Concert, rows, seatsPerRow int) (model.Concert, error) {
	var id string
	err := withTx(r.db, func(tx *sql.Tx) error {
		if err := tx.QueryRow(
			`INSERT INTO concerts (name, location, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING id`,
			c.Name, c.Location, c.StartTime, c.EndTime,
		).Scan(&id); err != nil {
			return err
		}
		_, err := tx.Exec(
			`INSERT INTO seats (concert_id, row_label, seat_number)
			 SELECT $1::UUID, chr(64 + r.n::INT), s.n
			   FROM generate_series(1, $2::INT) AS r(n), generate_series(1, $3::INT) AS s(n)`,
			id, rows, seatsPerRow,
		)
		return err
	})
	if err != nil {
		return model.Concert{}, err
	}
	return r.GetConcertByID(id)
}

// DeleteConcert removes a concert and its seats. The database refuses when a
// seat has ever been booked, so booking history is never lost.
func (r *concertRepository) DeleteConcert(id string) error {
	return requireOneRow(r.db.Exec(`DELETE FROM concerts WHERE id = $1`, id))
}

// UpdateConcert changes the concert only if it is still at the version the
// caller read. It returns sql.ErrNoRows when it is not, or does not exist.
func (r *concertRepository) UpdateConcert(c model.Concert) (model.Concert, error) {
	err := requireOneRow(r.db.Exec(
		`UPDATE concerts
		    SET name = $1, location = $2, start_time = $3, end_time = $4, updated_at = now(), version = version + 1
		  WHERE id = $5 AND version = $6`,
		c.Name, c.Location, c.StartTime, c.EndTime, c.ID, c.Version,
	))
	if err != nil {
		return model.Concert{}, err
	}
	return r.GetConcertByID(c.ID)
}
