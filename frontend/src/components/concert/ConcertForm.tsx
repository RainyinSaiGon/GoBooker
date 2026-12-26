"use client";

import { SubmitEvent, useState } from "react";
import { errorMessage, useCreateConcert } from "@/hooks";

const EMPTY = { name: "", location: "", start: "", end: "", rows: "5", seatsPerRow: "10" };

export default function ConcertForm() {
  const [form, setForm] = useState(EMPTY);
  const create = useCreateConcert({ onSuccess: () => setForm(EMPTY) });

  const field = (key: keyof typeof EMPTY, label: string, input: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`concert-${key}`}>{label}</label>
      <input
        id={`concert-${key}`}
        className="form-input"
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        required
        {...input}
      />
    </div>
  );

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    create.mutate({
      name: form.name,
      location: form.location,
      // The inputs hold local time; the API takes an exact moment.
      start_time: new Date(form.start).toISOString(),
      end_time: new Date(form.end).toISOString(),
      rows: Number(form.rows),
      seats_per_row: Number(form.seatsPerRow),
    });
  };

  return (
    <form className="card" style={{ height: "fit-content" }} onSubmit={handleSubmit}>
      <h2 style={{ marginBottom: "1.5rem" }}>Add a concert</h2>
      {create.isError && <div className="alert alert-danger">{errorMessage(create.error, "Failed to create the concert")}</div>}
      {create.isSuccess && <div className="alert alert-success">{create.data.name} was added.</div>}
      {field("name", "Name")}
      {field("location", "Location")}
      {field("start", "Starts", { type: "datetime-local" })}
      {field("end", "Ends", { type: "datetime-local", min: form.start })}
      {field("rows", "Rows (1 to 26)", { type: "number", min: 1, max: 26 })}
      {field("seatsPerRow", "Seats per row (1 to 50)", { type: "number", min: 1, max: 50 })}
      <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={create.isPending}>
        {create.isPending ? "Adding..." : "Add concert"}
      </button>
    </form>
  );
}
