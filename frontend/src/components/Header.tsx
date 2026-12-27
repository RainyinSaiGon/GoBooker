"use client";

import { useAuthStore } from "@/lib/store/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/hooks";
import { LogOut } from "lucide-react";
import Brand from "./Brand";
import Link from "next/link";
import NavBar from "@/components/NavBar";

export default function Header() {
  const { logout } = useAuthStore();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // ignore
    }
    logout();
    queryClient.clear();
  };

  return (
    <header className="header">
      <div className="container topbar">
        <Link href="/concerts">
          <Brand />
        </Link>
        <NavBar />
        <button onClick={handleLogout} className="logout">
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </header>
  );
}
