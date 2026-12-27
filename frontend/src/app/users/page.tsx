"use client";

import { useIsAdmin } from "@/lib/store/authStore";
import UserList from "@/components/user/UserList";

export default function UsersPage() {
  const admin = useIsAdmin();
  return admin ? (
    <UserList />
  ) : (
    <p role="alert" className="alert danger">
      Only admins can manage users.
    </p>
  );
}
