"use client";

import { SubmitEvent, useState } from "react";
import { Modal } from "../Controls";
import { type Concert, errorMessage, useCreateConcert } from "@/hooks";

const EMPTY = { name: "", location: "", start: "", end: "", rows: "5", seatsPerRow: "10" };

export default function ConcertForm({
  onAdded,
  onDismiss,
}: {
  onAdded: (show: Concert) => void;
  onDismiss: () => void;
}) {
  const [form, setForm] = useState(EMPTY);
  const create = useCreateConcert({ onSuccess: onAdded });

  const field = (
    key: keyof typeof EMPTY,
    label: string,
    input: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="field">
      <label className="form-label" htmlFor={`concert-${key}`}>
        {label}
      </label>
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
    if (new Date(form.end) <= new Date(form.start)) return;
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
    <Modal title="Add concert" onDismiss={onDismiss} busy={create.isPending}>
      <form onSubmit={handleSubmit}>
        {create.isError && (
          <div className="alert danger" role="alert">
            {errorMessage(create.error, "Failed to create the concert")}
          </div>
        )}
        {field("name", "Name")}
        {field("location", "Location")}
        <div className="pair">
          {field("start", "Starts", { type: "datetime-local" })}
          {field("end", "Ends", { type: "datetime-local", min: form.start })}
        </div>
        <div className="pair">
          {field("rows", "Rows (1 to 26)", { type: "number", min: 1, max: 26 })}
          {field("seatsPerRow", "Seats per row (1 to 50)", { type: "number", min: 1, max: 50 })}
        </div>
        {form.start && form.end && new Date(form.end) <= new Date(form.start) && (
          <p className="alert danger" role="alert">
            Choose an end time after the start.
          </p>
        )}
        <button type="submit" className="btn primary wide" disabled={create.isPending}>
          {create.isPending ? "Adding..." : "Add concert"}
        </button>
      </form>
    </Modal>
  );
}
