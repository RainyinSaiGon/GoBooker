"use client";

import { useIsAdmin } from "@/lib/store/authStore";
import ConcertList from "@/components/concert/ConcertList";
import ConcertForm from "@/components/concert/ConcertForm";

export default function ConcertsPage() {
  const isAdmin = useIsAdmin();

  return (
    <div className={isAdmin ? "dashboard-grid" : undefined}>
      <ConcertList />
      {isAdmin && <ConcertForm />}
    </div>
  );
}
