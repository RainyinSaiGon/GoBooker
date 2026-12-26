"use client";

import Link from "next/link";
import { useState } from "react";
import { errorMessage, useConcerts } from "@/hooks";
import { formatDateRange } from "@/lib/format";

export default function ConcertList() {
  const [page, setPage] = useState(1);
  const [location, setLocation] = useState("");
  const { data, isPending, isError, error } = useConcerts(page, location);

  return (
    <div className="card stack" style={{ height: "fit-content" }}>
      <h2>Concerts</h2>
      <input
        type="search"
        className="form-input"
        aria-label="Search by location"
        placeholder="Search by location..."
        value={location}
        onChange={(e) => {
          setLocation(e.target.value);
          setPage(1);
        }}
      />

      {isPending ? (
        <p className="text-muted">Loading concerts...</p>
      ) : isError ? (
        <div className="alert alert-danger" style={{ margin: 0 }}>{errorMessage(error, "Failed to load concerts")}</div>
      ) : data.concerts.length === 0 ? (
        <p className="text-muted">No concerts found.</p>
      ) : (
        <ul className="list">
          {data.concerts.map((c) => (
            <li key={c.id}>
              <Link href={`/concerts/${c.id}`} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <p className="text-muted">{c.location} · {formatDateRange(c.start_time, c.end_time)}</p>
                </div>
                <span className={`badge ${c.available_seats > 0 ? "badge-customer" : "badge-full"}`}>
                  {c.available_seats > 0 ? `${c.available_seats} free` : "Sold out"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex-between">
          <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-muted">Page {data.page} of {data.totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
