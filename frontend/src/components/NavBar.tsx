"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIsAdmin } from "@/lib/store/authStore";

export default function NavBar() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();

  const links = [
    { href: "/concerts", label: "Concerts" },
    { href: "/bookings", label: "My bookings" },
    ...(isAdmin ? [{ href: "/users", label: "Users" }] : []),
  ];

  return (
    <nav className="nav" aria-label="Main">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="nav-link"
          aria-current={pathname.startsWith(href) ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
