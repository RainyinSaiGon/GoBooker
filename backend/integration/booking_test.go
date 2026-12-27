// Package integration checks concerts and bookings against a real database.
// The tests are skipped unless TEST_DATABASE_URL is set.
package integration

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"backend/migrations"
	"backend/model"
	"backend/repository"
	"backend/service"

	_ "github.com/jackc/pgx/v5/stdlib"
)

type app struct {
	t        *testing.T
	db       *sql.DB
	concerts service.ConcertService
	bookings service.BookingService
}

func newApp(t *testing.T) *app {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set, skipping integration tests")
	}
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	for range 2 { // the second run must change nothing
		if err := migrations.Run(db); err != nil {
			t.Fatalf("migrations: %v", err)
		}
	}
	return &app{
		t: t, db: db,
		concerts: service.NewConcertService(repository.NewConcertRepository(db)),
		bookings: service.NewBookingService(repository.NewBookingRepository(db)),
	}
}

func (a *app) user(name string) string {
	a.t.Helper()
	u, err := repository.NewUserRepository(a.db).CreateUser(model.User{
		Name: name, Email: fmt.Sprintf("%s-%d@example.com", name, time.Now().UnixNano()),
		Password: "unused", Role: model.RoleCustomer,
	})
	if err != nil {
		a.t.Fatal(err)
	}
	a.t.Cleanup(func() { a.db.Exec(`DELETE FROM users WHERE id = $1`, u.ID) })
	return u.ID
}

func (a *app) concert(rows, seatsPerRow int) model.Concert {
	a.t.Helper()
	start := time.Now().Add(48 * time.Hour)
	c, err := a.concerts.CreateConcert(model.Concert{
		Name: "Test concert", Location: "Hanoi", StartTime: start, EndTime: start.Add(2 * time.Hour),
	}, rows, seatsPerRow)
	if err != nil {
		a.t.Fatalf("CreateConcert: %v", err)
	}
	a.t.Cleanup(func() {
		a.db.Exec(`DELETE FROM bookings WHERE seat_id IN (SELECT id FROM seats WHERE concert_id = $1)`, c.ID)
		a.db.Exec(`DELETE FROM concerts WHERE id = $1`, c.ID)
	})
	return c
}

func (a *app) seats(concertID, userID string) []model.Seat {
	a.t.Helper()
	seats, err := a.concerts.GetSeats(concertID, userID)
	if err != nil {
		a.t.Fatal(err)
	}
	return seats
}

func TestManyUsersRaceForOneSeat(t *testing.T) {
	a := newApp(t)
	c := a.concert(1, 2)
	seat := a.seats(c.ID, "00000000-0000-0000-0000-000000000000")[0]

	const racers = 40
	users := make([]string, racers)
	for i := range users {
		users[i] = a.user("racer")
	}

	errs := make([]error, racers)
	start := make(chan struct{})
	var wg sync.WaitGroup
	for i := range racers {
		wg.Go(func() {
			<-start
			_, errs[i] = a.bookings.BookSeat(users[i], c.ID, seat.ID)
		})
	}
	close(start)
	wg.Wait()

	won := 0
	for _, err := range errs {
		if err == nil {
			won++
		} else if !errors.Is(err, service.ErrSeatTaken) {
			t.Errorf("a losing request got %v, want ErrSeatTaken", err)
		}
	}
	if won != 1 {
		t.Errorf("%d requests booked the seat, want exactly 1", won)
	}
	if got, _ := a.concerts.GetConcertByID(c.ID); got.AvailableSeats != 1 {
		t.Errorf("available seats = %d, want 1", got.AvailableSeats)
	}
}

func TestCancelFreesTheSeat(t *testing.T) {
	a := newApp(t)
	c := a.concert(1, 1)
	alice, bob := a.user("alice"), a.user("bob")
	seat := a.seats(c.ID, alice)[0]

	booking, err := a.bookings.BookSeat(alice, c.ID, seat.ID)
	if err != nil {
		t.Fatal(err)
	}
	if s := a.seats(c.ID, alice)[0]; !s.Booked || !s.Mine {
		t.Errorf("owner sees %+v, want booked and mine", s)
	}
	if s := a.seats(c.ID, bob)[0]; !s.Booked || s.Mine {
		t.Errorf("another user sees %+v, want booked and not mine", s)
	}
	if err := a.bookings.CancelBooking(booking.ID, bob); !errors.Is(err, service.ErrBookingNotFound) {
		t.Errorf("another user cancelling got %v, want ErrBookingNotFound", err)
	}
	if err := a.bookings.CancelBooking(booking.ID, alice); err != nil {
		t.Fatalf("CancelBooking: %v", err)
	}
	if mine, _ := a.bookings.GetMyBookings(alice); len(mine) != 0 {
		t.Errorf("cancelled booking is still listed: %+v", mine)
	}
	if _, err := a.bookings.BookSeat(bob, c.ID, seat.ID); err != nil {
		t.Errorf("booking a freed seat: %v", err)
	}
}

func TestCannotBookOutsideTheConcert(t *testing.T) {
	a := newApp(t)
	c, other := a.concert(1, 1), a.concert(1, 1)
	user := a.user("carol")
	seat := a.seats(c.ID, user)[0]

	if _, err := a.bookings.BookSeat(user, other.ID, seat.ID); !errors.Is(err, service.ErrSeatNotBookable) {
		t.Errorf("seat of another concert: got %v, want ErrSeatNotBookable", err)
	}
	if _, err := a.db.Exec(`UPDATE concerts SET start_time = now() - INTERVAL '1 hour' WHERE id = $1`, c.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := a.bookings.BookSeat(user, c.ID, seat.ID); !errors.Is(err, service.ErrSeatNotBookable) {
		t.Errorf("started concert: got %v, want ErrSeatNotBookable", err)
	}
}

func TestConcertLifecycle(t *testing.T) {
	a := newApp(t)
	c := a.concert(3, 4)
	if c.TotalSeats != 12 || c.AvailableSeats != 12 || c.Version != 1 {
		t.Fatalf("new concert = %+v, want 12 free seats at version 1", c)
	}
	user := a.user("dan")
	seats := a.seats(c.ID, user)
	if first, last := seats[0], seats[11]; first.Row != "A" || first.Number != 1 || last.Row != "C" || last.Number != 4 {
		t.Errorf("seats run from %+v to %+v, want A1 to C4", first, last)
	}

	edit := c
	edit.Name = "Renamed"
	updated, err := a.concerts.UpdateConcert(edit)
	if err != nil || updated.Name != "Renamed" || updated.Version != 2 {
		t.Fatalf("UpdateConcert = %+v, %v", updated, err)
	}
	if _, err := a.concerts.UpdateConcert(edit); !errors.Is(err, service.ErrConcertChanged) {
		t.Errorf("update from an old version: got %v, want ErrConcertChanged", err)
	}

	if _, err := a.bookings.BookSeat(user, c.ID, seats[0].ID); err != nil {
		t.Fatal(err)
	}
	if err := a.concerts.DeleteConcert(c.ID); !errors.Is(err, service.ErrConcertHasBookings) {
		t.Errorf("deleting a booked concert: got %v, want ErrConcertHasBookings", err)
	}
	unbooked := a.concert(1, 1)
	if err := a.concerts.DeleteConcert(unbooked.ID); err != nil {
		t.Errorf("DeleteConcert: %v", err)
	}
	if _, err := a.concerts.GetConcertByID(unbooked.ID); !errors.Is(err, service.ErrConcertNotFound) {
		t.Errorf("after delete: got %v, want ErrConcertNotFound", err)
	}

	found, total, err := a.concerts.GetAllConcerts(model.ConcertFilter{Location: "hanoi"}, 1, 100)
	if err != nil || total < 1 || len(found) < 1 {
		t.Errorf("search by location: %d of %d, %v", len(found), total, err)
	}
	found, total, err = a.concerts.GetAllConcerts(model.ConcertFilter{Query: "  reNAMed ", Upcoming: true}, 1, 1)
	if err != nil || total < 1 || len(found) != 1 || found[0].Name != "Renamed" {
		t.Fatalf("search upcoming concerts by name: %v of %d, %v", found, total, err)
	}
	past := a.concert(1, 1)
	past.StartTime = time.Now().Add(-2 * time.Hour)
	past.EndTime = time.Now().Add(-time.Hour)
	past.Name = "Past " + c.ID
	if _, err := a.concerts.UpdateConcert(past); err != nil {
		t.Fatal(err)
	}
	found, total, err = a.concerts.GetAllConcerts(model.ConcertFilter{Query: past.Name, Upcoming: true}, 1, 10)
	if err != nil || total != 0 || len(found) != 0 {
		t.Errorf("past show included: %v of %d, %v", found, total, err)
	}
}
