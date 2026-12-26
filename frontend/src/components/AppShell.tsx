"use client";

import { ReactNode, useSyncExternalStore } from "react";
import { useAuthStore } from "@/lib/store/authStore";
import Header from "@/components/Header";
import LoginForm from "@/components/LoginForm";

const noSubscription = () => () => {};

/** Shows the page to signed-in users, and the sign-in form to everyone else. */
export default function AppShell({ children }: { children: ReactNode }) {
  // The token lives in localStorage, so the server cannot know who is signed in.
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  const { token } = useAuthStore();

  if (!inBrowser) {
    return (
      <div className="flex-center" style={{ minHeight: "100vh" }}>
        <div className="text-muted">Loading GoBooker...</div>
      </div>
    );
  }

  if (!token) {
    return <LoginForm />;
  }

  return (
    <div className="container animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <Header />
      <main>{children}</main>
    </div>
  );
}
