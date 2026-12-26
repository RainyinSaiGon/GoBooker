"use client";

import Link from "next/link";
import { errorMessage, useCancelBooking, useMyBookings } from "@/hooks";
import { formatDateRange } from "@/lib/format";

export default function BookingsPage() {
  const { data: bookings, isPending, isError, error } = useMyBookings();
  const cancel = useCancelBooking();

  return (
    <div className="card stack">
      <h2>My bookings</h2>
      {cancel.isError && (
        <div className="alert alert-danger" style={{ margin: 0 }}>{errorMessage(cancel.error, "Failed to cancel")}</div>
      )}
      {isPending ? (
        <p className="text-muted">Loading bookings...</p>
      ) : isError ? (
        <div className="alert alert-danger" style={{ margin: 0 }}>{errorMessage(error, "Failed to load bookings")}</div>
      ) : bookings.length === 0 ? (
        <p className="text-muted">
          You have no bookings yet. <Link href="/concerts" className="text-link">Find a concert</Link>
        </p>
      ) : (
        <ul className="list">
          {bookings.map((b) => (
            <li key={b.id} className="list-item">
              <div>
                <Link href={`/concerts/${b.concert_id}`} style={{ fontWeight: 600 }}>{b.concert_name}</Link>
                <p className="text-muted">
                  Seat {b.row}{b.number} · {b.location} · {formatDateRange(b.start_time)}
                </p>
              </div>
              {new Date(b.start_time) > new Date() && (
                <button
                  className="btn btn-secondary"
                  disabled={cancel.isPending}
                  onClick={() => confirm(`Cancel seat ${b.row}${b.number} for ${b.concert_name}?`) && cancel.mutate(b.id)}
                >
                  Cancel booking
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
