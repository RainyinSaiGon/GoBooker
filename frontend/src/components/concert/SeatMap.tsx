import { Seat } from "@/hooks";

interface SeatMapProps {
  seats: Seat[];
  selectedId: string | null;
  disabled: boolean;
  onSelect: (seat: Seat) => void;
}

function seatState(seat: Seat, selectedId: string | null) {
  if (seat.mine) return "yours";
  if (seat.booked) return "taken";
  return seat.id === selectedId ? "selected" : "free";
}

export default function SeatMap({ seats, selectedId, disabled, onSelect }: SeatMapProps) {
  const rows = [...new Set(seats.map((seat) => seat.row))];

  return (
    <div>
      <div className="seat-map">
        <div className="stage">Stage</div>
        {rows.map((row) => (
          <div key={row} className="seat-row">
            <span className="seat-row-label">{row}</span>
            {seats.filter((seat) => seat.row === row).map((seat) => {
              const state = seatState(seat, selectedId);
              return (
                <button
                  key={seat.id}
                  type="button"
                  className={`seat seat-${state}`}
                  disabled={disabled || seat.booked}
                  aria-pressed={state === "selected"}
                  aria-label={`Seat ${seat.row}${seat.number}, ${state}`}
                  onClick={() => onSelect(seat)}
                >
                  {seat.number}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="seat-legend text-muted" aria-hidden="true">
        {["free", "selected", "yours", "taken"].map((state) => (
          <span key={state}><i className={`seat seat-${state}`} /> {state}</span>
        ))}
      </div>
    </div>
  );
}
