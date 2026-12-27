"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, LayoutGrid, List, MapPin, Plus, Ticket, Clock3 } from "lucide-react";
import { errorMessage, useConcerts, type Concert } from "@/hooks";
import { useIsAdmin } from "@/lib/store/authStore";
import { Pager, SearchBox } from "../Controls";
import Artwork from "./Artwork";
import ConcertForm from "./ConcertForm";

function Show({ concert }: { concert: Concert }) {
  const { id, name, location, available_seats: left, start_time } = concert;
  const date = new Date(start_time);
  const closed = date <= new Date();
  return (
    <li>
      <Link href={`/concerts/${id}`} className="show">
        <div className="cover">
          <Artwork name={name} />
          <time dateTime={start_time} className="date">
            {date.toLocaleString("en-GB", { month: "short" })}
            <strong>{date.getDate()}</strong>
          </time>
        </div>
        <div className="show-copy">
          <div>
            <h2>{name}</h2>
            <p>
              <MapPin /> {location}
            </p>
            <p>
              <Clock3 />{" "}
              {date.toLocaleString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <div className="row availability">
            <span className={closed || !left ? "muted" : ""}>
              <Ticket size={17} />
              {closed
                ? "Booking closed"
                : left
                  ? `${left} seat${left === 1 ? "" : "s"} left`
                  : "Sold out"}
            </span>
            <ArrowUpRight className="arrow" />
          </div>
        </div>
      </Link>
    </li>
  );
}

export default function ConcertList() {
  const params = useSearchParams();
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  const query = params.get("q") || "";
  const upcoming = !params.has("all");
  const list = params.get("view") === "list";
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<Concert | null>(null);
  const admin = useIsAdmin();
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useConcerts(
    page,
    query,
    upcoming,
  );

  function change(key: string, value: string) {
    const url = new URL(window.location.href);
    if (key === "q" || key === "all") url.searchParams.delete("page");
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="page-title row">
        <h1>Live concerts</h1>
        {admin && (
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={18} /> Add concert
          </button>
        )}
      </div>
      {adding && (
        <ConcertForm
          onDismiss={() => setAdding(false)}
          onAdded={(show) => {
            setAdding(false);
            setCreated(show);
          }}
        />
      )}
      {created && (
        <p role="status" className="alert success">
          Concert added.{" "}
          <Link className="text-link" href={`/concerts/${created.id}`}>
            View {created.name}
          </Link>
        </p>
      )}
      <div className="toolbar">
        <SearchBox
          hint="Search concerts, venues or cities"
          initial={query}
          onSearch={(value) => change("q", value)}
        />
        <select
          aria-label="Concert dates"
          value={upcoming ? "" : "1"}
          onChange={(e) => change("all", e.target.value)}
        >
          <option value="">Upcoming</option>
          <option value="1">All dates</option>
        </select>
        <div className="views">
          <button aria-label="Grid view" aria-pressed={!list} onClick={() => change("view", "")}>
            <LayoutGrid size={19} />
          </button>
          <button aria-label="List view" aria-pressed={list} onClick={() => change("view", "list")}>
            <List size={21} />
          </button>
        </div>
      </div>
      {isPending ? (
        <p className="empty" role="status">
          Loading concerts…
        </p>
      ) : isError ? (
        <div className="alert danger" role="alert">
          {errorMessage(error, "Unable to load concerts.")}{" "}
          <button className="text-link" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          {data.concerts.length ? (
            <ul className={list ? "shows compact" : "shows"} aria-busy={isPlaceholderData}>
              {data.concerts.map((c) => (
                <Show key={c.id} concert={c} />
              ))}
            </ul>
          ) : (
            <div className="empty" role="status">
              <Ticket size={32} />
              <h2>{query ? "No matching concerts" : "No concerts here yet"}</h2>
              {query ? (
                "Try another name, venue or city."
              ) : upcoming ? (
                <button className="text-link" onClick={() => change("all", "1")}>
                  See all dates
                </button>
              ) : (
                "Check back for new shows."
              )}
            </div>
          )}
          <Pager page={page} pages={data.totalPages} onChange={(p) => change("page", String(p))} />
        </>
      )}
    </>
  );
}
