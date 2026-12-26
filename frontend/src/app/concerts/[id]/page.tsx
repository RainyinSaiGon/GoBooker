"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { errorMessage, useBookSeat, useConcert, useDeleteConcert, useSeats } from "@/hooks";
import { formatDateRange } from "@/lib/format";
import { useIsAdmin } from "@/lib/store/authStore";
import SeatMap from "@/components/concert/SeatMap";

export default function ConcertPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isAdmin = useIsAdmin();
  const [seatId, setSeatId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const concert = useConcert(id);
  const seats = useSeats(id);
  // A seat someone else took since the last refresh can no longer be selected.
  const selected = seats.data?.find((seat) => seat.id === seatId && !seat.booked);

  const bookSeat = useBookSeat(id, {
    onSuccess: (booking) => {
      setSeatId(null);
      setMessage({ kind: "success", text: `Seat ${booking.row}${booking.number} is yours.` });
    },
    onError: (err) => setMessage({ kind: "danger", text: errorMessage(err, "Failed to book the seat") }),
  });
  const deleteConcert = useDeleteConcert({
    onSuccess: () => router.push("/concerts"),
    onError: (err) => setMessage({ kind: "danger", text: errorMessage(err, "Failed to delete the concert") }),
  });

  if (concert.isPending || seats.isPending) {
    return <div className="card text-muted">Loading concert...</div>;
  }
  if (concert.isError || seats.isError) {
    return (
      <div className="alert alert-danger">{errorMessage(concert.error ?? seats.error, "Failed to load the concert")}</div>
    );
  }

  const { name, location, start_time, end_time, available_seats, total_seats } = concert.data;
  const started = new Date(start_time) <= new Date();

  return (
    <div className="card stack">
      <Link href="/concerts" className="text-link">← All concerts</Link>
      <div className="flex-between" style={{ gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h2>{name}</h2>
          <p className="text-muted">{location} · {formatDateRange(start_time, end_time)}</p>
          <p className="text-muted">{available_seats} of {total_seats} seats free</p>
        </div>
        {isAdmin && (
          <button
            className="btn btn-danger"
            disabled={deleteConcert.isPending}
            onClick={() => confirm(`Delete ${name}?`) && deleteConcert.mutate(id)}
          >
            Delete concert
          </button>
        )}
      </div>

      {message && <div role="status" className={`alert alert-${message.kind}`} style={{ margin: 0 }}>{message.text}</div>}

      <SeatMap
        seats={seats.data}
        selectedId={selected?.id ?? null}
        disabled={started}
        onSelect={(seat) => {
          setMessage(null);
          setSeatId(seat.id);
        }}
      />

      {started ? (
        <p className="text-muted">Booking is closed because this concert has started.</p>
      ) : (
        <button
          className="btn btn-primary"
          disabled={!selected || bookSeat.isPending}
          onClick={() => selected && bookSeat.mutate(selected.id)}
        >
          {bookSeat.isPending ? "Booking..." : selected ? `Book seat ${selected.row}${selected.number}` : "Choose a seat"}
        </button>
      )}
    </div>
  );
}
