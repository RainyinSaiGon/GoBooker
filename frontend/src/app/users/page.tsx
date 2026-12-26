"use client";

import { useState } from "react";
import { User } from "@/hooks";
import { useIsAdmin } from "@/lib/store/authStore";
import UserList from "@/components/user/UserList";
import UserForm from "@/components/user/UserForm";

export default function UsersPage() {
  const isAdmin = useIsAdmin();
  const [editingUser, setEditingUser] = useState<User | null>(null);

  if (!isAdmin) {
    return <div className="alert alert-danger">Only admins can manage users.</div>;
  }

  return (
    <div className="dashboard-grid">
      <UserList
        onEditUser={(user) => setEditingUser(user)}
        editingUserId={editingUser ? editingUser.id : null}
      />
      <UserForm editingUser={editingUser} onFinished={() => setEditingUser(null)} />
    </div>
  );
}
