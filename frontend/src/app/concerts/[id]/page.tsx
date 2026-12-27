"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, MapPin, Trash2 } from "lucide-react";
import { errorMessage, useBookSeat, useConcert, useDeleteConcert, useSeats } from "@/hooks";
import { formatDateRange } from "@/lib/format";
import { useIsAdmin } from "@/lib/store/authStore";
import SeatMap from "@/components/concert/SeatMap";
import Artwork from "@/components/concert/Artwork";
import { Modal } from "@/components/Controls";

export default function ConcertPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isAdmin = useIsAdmin();
  const [seatId, setSeatId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const concert = useConcert(id);
  const seats = useSeats(id);
  const selected = seats.data?.find((seat) => seat.id === seatId && !seat.booked);
  const book = useBookSeat(id, {
    onSuccess: () => setSeatId(null),
    onError: () => setSeatId(null),
  });
  const remove = useDeleteConcert({ onSuccess: () => router.replace("/concerts") });

  if (!concert.data || !seats.data) {
    return concert.isError || seats.isError ? (
      <div className="alert danger" role="alert">
        {errorMessage(concert.error ?? seats.error, "Unable to load concert.")}{" "}
        <Link className="text-link" href="/concerts">
          All concerts
        </Link>
      </div>
    ) : (
      <div className="empty" role="status">
        Loading seat map…
      </div>
    );
  }

  const { name, location, start_time, end_time } = concert.data;
  const available = seats.data.filter((s) => !s.booked).length;
  const started = new Date(start_time) <= new Date();
  const closed = started || available === 0;
  const lost = seatId && !selected && !book.isPending;
  const label = selected ? selected.row + selected.number : "";

  return (
    <>
      <div className="row back">
        <Link href="/concerts">
          <ArrowLeft size={17} /> All concerts
        </Link>
        {isAdmin && (
          <button className="danger btn" disabled={book.isPending} onClick={() => setDeleting(true)}>
            <Trash2 size={16} /> Delete concert
          </button>
        )}
      </div>
      {deleting && (
        <Modal
          title="Delete concert?"
          busy={remove.isPending}
          onDismiss={() => {
            setDeleting(false);
            remove.reset();
          }}
        >
          <p>This will permanently remove {name} and its seating plan.</p>
          {remove.isError && (
            <p className="alert danger" role="alert">
              {errorMessage(remove.error, "Unable to delete concert.")}
            </p>
          )}
          <button
            className="btn danger wide"
            disabled={remove.isPending}
            onClick={() => remove.mutate(id)}
          >
            Delete concert
          </button>
        </Modal>
      )}
      <div className="event">
        <div className="cover">
          <Artwork name={name} />
        </div>
        <div>
          <h1>{name}</h1>
          <p>
            <MapPin /> {location}
          </p>
          <p>
            <CalendarDays /> {formatDateRange(start_time, end_time)}
          </p>
        </div>
      </div>
      <div className="booking-grid">
        <SeatMap
          seats={seats.data}
          selectedId={selected?.id ?? null}
          disabled={started || book.isPending || seats.isError}
          onSelect={(seat) => {
            book.reset();
            setSeatId(seat.id === seatId ? null : seat.id);
          }}
        />
        <aside className="summary panel">
          <div className="row">
            <h2>Your seat</h2>
            <span className="stock">
              {available} / {seats.data.length} free
            </span>
          </div>
          <div aria-live="polite">
            {book.isSuccess ? (
              <div className="confirmation">
                <CheckCircle2 /> Seat {book.data.row}
                {book.data.number} booked
              </div>
            ) : selected && !closed ? (
              <div className="selection">
                <div>
                  Row <b>{selected.row}</b>
                </div>
                <div>
                  Seat <b>{selected.number}</b>
                </div>
              </div>
            ) : (
              <p className="hint">
                {started
                  ? "Booking has closed for this show."
                  : !available
                    ? "This show is sold out."
                    : "Pick an available seat on the map."}
              </p>
            )}
            {lost && <p className="alert danger">That seat was just taken. Choose another seat.</p>}
            {book.isError && (
              <p className="alert danger">
                {errorMessage(book.error, "Booking failed. Check your bookings before retrying.")}
              </p>
            )}
            {seats.isError && (
              <p className="alert danger">
                Seat updates paused.{" "}
                <button className="text-link" onClick={() => seats.refetch()}>
                  Refresh map
                </button>
              </p>
            )}
          </div>
          {book.isSuccess || closed ? (
            <Link className="btn primary wide" href="/bookings">
              My bookings <ArrowRight size={18} />
            </Link>
          ) : (
            <button
              className="btn primary wide"
              disabled={!selected || book.isPending || seats.isError}
              onClick={() => selected && book.mutate(selected.id)}
            >
              {book.isPending ? "Booking…" : selected ? `Book seat ${label}` : "Book seat"}{" "}
              <ArrowRight size={18} />
            </button>
          )}
          {!closed && !book.isSuccess && <small>Seats are only reserved once booked.</small>}
        </aside>
      </div>
    </>
  );
}
