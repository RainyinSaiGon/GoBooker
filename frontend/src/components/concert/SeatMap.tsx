import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { Seat } from "@/hooks";

interface SeatMapProps {
  seats: Seat[];
  selectedId: string | null;
  disabled: boolean;
  onSelect: (seat: Seat) => void;
}

export default function SeatMap({ seats, selectedId, disabled, onSelect }: SeatMapProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [fit, setFit] = useState(36);
  const size = zoom ?? fit;
  const rows = new Map<string, Seat[]>();
  for (const seat of seats) {
    if (!rows.has(seat.row)) rows.set(seat.row, []);
    rows.get(seat.row)!.push(seat);
  }

  const columns = Math.max(1, ...[...rows.values()].map((row) => row.length));
  useEffect(() => {
    // Match the sticky row label, outer padding and 0.16em seat gaps.
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const usable = width - (width < 500 ? 28 : 54);
      setFit(Math.max(24, Math.min(36, Math.floor(usable / (columns * 1.16)))));
    });
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, [columns]);

  return (
    <section className="map panel" aria-label="Seat map">
      <div className="row map-head">
        <h2>Choose a seat</h2>
        <div className="views">
          <button
            aria-label="Zoom out"
            disabled={size === 24}
            onClick={() => setZoom(Math.max(24, size - 6))}
          >
            <Minus size={16} />
          </button>
          <button
            aria-label="Zoom in"
            disabled={size === 48}
            onClick={() => setZoom(Math.min(48, size + 6))}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div className="legend">
        <span>
          <i className="seat free" />
          Available
        </span>
        <span>
          <i className="seat selected">
            <Check />
          </i>
          Selected
        </span>
        <span>
          <i className="seat yours">
            <Check />
          </i>
          Yours
        </span>
        <span>
          <i className="seat taken">
            <X />
          </i>
          Taken
        </span>
      </div>
      <div className="stage">Stage</div>
      <div
        ref={viewport}
        className="viewport"
        tabIndex={0}
        role="region"
        aria-label="Scroll to see all rows and seats"
      >
        <div className="seating" style={{ fontSize: size }}>
          {[...rows].map(([row, rowSeats]) => (
            <div className="seats" key={row}>
              <b>{row}</b>
              {rowSeats.map((seat) => {
                const state = seat.mine
                  ? "yours"
                  : seat.booked
                    ? "taken"
                    : seat.id === selectedId
                      ? "selected"
                      : "free";
                return (
                  <button
                    key={seat.id}
                    type="button"
                    className={`seat ${state}`}
                    disabled={disabled || seat.booked}
                    aria-pressed={state === "selected"}
                    aria-label={`Seat ${row}${seat.number}, ${state}`}
                    title={`${row}${seat.number} · ${state}`}
                    onClick={() => onSelect(seat)}
                  >
                    {state === "taken" ? (
                      <X />
                    ) : state === "selected" || state === "yours" ? (
                      <Check />
                    ) : (
                      <span>{seat.number}</span>
                    )}
                  </button>
                );
              })}
              <b>{row}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
