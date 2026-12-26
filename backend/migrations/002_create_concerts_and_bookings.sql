-- ============================================================
-- Migration: 002_create_concerts_and_bookings.sql
-- Description: Concerts, their seats, and seat bookings
-- ============================================================

CREATE TABLE IF NOT EXISTS concerts (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT        NOT NULL,
    location    TEXT        NOT NULL,
    start_time  TIMESTAMPTZ NOT NULL,
    end_time    TIMESTAMPTZ NOT NULL,
    version     INT8        NOT NULL DEFAULT 1,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT concerts_ends_after_start CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_concerts_start_time ON concerts (start_time);

CREATE TABLE IF NOT EXISTS seats (
    id          UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
    concert_id  UUID  NOT NULL REFERENCES concerts (id) ON DELETE CASCADE,
    row_label   TEXT  NOT NULL,
    seat_number INT8  NOT NULL,
    CONSTRAINT seats_unique_position UNIQUE (concert_id, row_label, seat_number)
);

CREATE TABLE IF NOT EXISTS bookings (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    seat_id      UUID        NOT NULL REFERENCES seats (id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ
);

-- This index is what prevents double-booking: a seat can have any number of
-- cancelled bookings, but at most one active one, however many requests race.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_active_per_seat
    ON bookings (seat_id) WHERE cancelled_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
