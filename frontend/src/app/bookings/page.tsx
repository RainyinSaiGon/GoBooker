"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { type Booking, errorMessage, useCancelBooking, useMyBookings } from "@/hooks";
import { formatDateRange } from "@/lib/format";
import { Modal } from "@/components/Controls";
import Artwork from "@/components/concert/Artwork";

export default function BookingsPage() {
  const { data, isPending, isError, error, refetch } = useMyBookings();
  const [target, setTarget] = useState<Booking | null>(null);
  const cancel = useCancelBooking();
  const dismiss = () => {
    setTarget(null);
    cancel.reset();
  };
  const groups = [true, false].map((upcoming) => ({
    title: upcoming ? "Upcoming" : "Past shows",
    upcoming,
    tickets: data
      ?.filter((b) => new Date(b.start_time) > new Date() === upcoming)
      .sort((a, b) => (Date.parse(a.start_time) - Date.parse(b.start_time)) * (upcoming ? 1 : -1)),
  }));

  return (
    <>
      <div className="page-title">
        <h1>My bookings</h1>
      </div>
      {target && (
        <Modal title="Cancel booking?" busy={cancel.isPending} onDismiss={dismiss}>
          <p>
            Seat{" "}
            <strong>
              {target.row}
              {target.number}
            </strong>{" "}
            at {target.concert_name} will be released for someone else to book.
          </p>
          {cancel.isError && (
            <p className="alert danger" role="alert">
              {errorMessage(cancel.error, "Unable to cancel booking.")}
            </p>
          )}
          <div className="row">
            <button className="btn" disabled={cancel.isPending} onClick={dismiss}>
              Keep seat
            </button>
            <button
              className="btn danger"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(target.id, { onSuccess: () => setTarget(null) })}
            >
              Cancel booking
            </button>
          </div>
        </Modal>
      )}
      {cancel.isSuccess && (
        <p role="status" className="alert success">
          Booking cancelled.
        </p>
      )}
      {isPending ? (
        <p role="status">Loading bookings…</p>
      ) : isError ? (
        <p className="alert danger" role="alert">
          {errorMessage(error, "Could not load bookings.")}{" "}
          <button className="text-link" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : data.length === 0 ? (
        <div className="empty">
          <Ticket size={36} />
          <h2>No bookings yet</h2>
          <Link href="/concerts" className="btn primary">
            Find a concert
          </Link>
        </div>
      ) : (
        groups.map(({ title, upcoming, tickets }) =>
          tickets?.length ? (
            <section key={title} className="tickets">
              <h2>
                {title} ({tickets.length})
              </h2>
              {tickets.map((b) => (
                <article key={b.id} className="ticket panel">
                  <div className="cover">
                    <Artwork name={b.concert_name} />
                  </div>
                  <div className="info">
                    <h3>
                      <Link href={`/concerts/${b.concert_id}`}>{b.concert_name}</Link>
                    </h3>
                    <p>
                      <CalendarDays /> {formatDateRange(b.start_time)}
                    </p>
                    <p>
                      <MapPin /> {b.location}
                    </p>
                  </div>
                  <div className="stub">
                    <span>
                      Seat{" "}
                      <strong>
                        {b.row}
                        {b.number}
                      </strong>
                    </span>
                    {upcoming && (
                      <button
                        className="text-link"
                        onClick={() => {
                          cancel.reset();
                          setTarget(b);
                        }}
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          ) : null,
        )
      )}
    </>
  );
}
