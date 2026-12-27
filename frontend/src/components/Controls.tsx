"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";

export function Modal({
  title,
  children,
  onDismiss,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onDismiss: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      <div className="row">
        <h2 id="modal-title">{title}</h2>
        <button className="icon" disabled={busy} aria-label="Close" onClick={onDismiss}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function SearchBox({
  hint,
  initial = "",
  onSearch,
}: {
  hint: string;
  initial?: string;
  onSearch: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function update(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim()), next ? 220 : 0);
  }
  return (
    <div className="control search">
      <Search />
      <input
        aria-label={hint}
        placeholder={hint}
        value={value}
        onChange={(e) => update(e.target.value)}
      />
      {value && (
        <button className="icon" aria-label="Clear search" onClick={() => update("")}>
          <X size={18} />
        </button>
      )}
    </div>
  );
}

export function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages < 2 && page === 1) return null;
  function jump(value: number) {
    onChange(value);
    window.scrollTo(0, 0);
  }
  return (
    <nav className="pager" aria-label="Pages">
      <button className="btn" disabled={page <= 1} onClick={() => jump(page - 1)}>
        <ArrowLeft size={16} /> Prev
      </button>
      <span>
        {page} / {Math.max(1, pages)}
      </span>
      <button className="btn" disabled={page >= pages} onClick={() => jump(page + 1)}>
        Next <ArrowRight size={16} />
      </button>
    </nav>
  );
}
