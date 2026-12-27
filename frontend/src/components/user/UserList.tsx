"use client";

import { useState } from "react";
import { errorMessage, type User, useUsers, useDeleteUser } from "@/hooks";
import { Trash2, Pencil, UserPlus, RefreshCw } from "lucide-react";
import { Modal, SearchBox, Pager } from "../Controls";
import UserForm from "./UserForm";

type Dialog = { mode: "edit"; user: User | null } | { mode: "delete"; user: User };

export default function UserList() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [message, setMessage] = useState("");
  const { data, isPending, error, refetch } = useUsers(page, query);
  const remove = useDeleteUser({
    onSuccess: () => {
      if (data?.users.length === 1 && page > 1) setPage(page - 1);
      setMessage("User deleted.");
      setDialog(null);
    },
  });
  return (
    <>
      <div className="page-title row">
        <h1>Users</h1>
        <button className="btn primary" onClick={() => setDialog({ mode: "edit", user: null })}>
          <UserPlus size={18} />
          Add user
        </button>
      </div>
      {dialog?.mode === "edit" && (
        <UserForm
          user={dialog.user}
          onDismiss={() => setDialog(null)}
          onSaved={() => {
            setMessage(dialog.user ? "Changes saved." : "User created.");
            setDialog(null);
          }}
        />
      )}
      {dialog?.mode === "delete" && (
        <Modal title="Delete user?" onDismiss={() => setDialog(null)} busy={remove.isPending}>
          <p>This will permanently delete {dialog.user.email} and their bookings.</p>
          {remove.isError && (
            <p className="alert danger" role="alert">
              {errorMessage(remove.error, "Unable to delete user.")}
            </p>
          )}
          <button
            className="btn danger wide"
            disabled={remove.isPending}
            onClick={() => remove.mutate(dialog.user.id)}
          >
            Delete user
          </button>
        </Modal>
      )}
      <div className="toolbar">
        <SearchBox
          hint="Search by name or email"
          onSearch={(value) => {
            setPage(1);
            setQuery(value);
          }}
        />
        <button className="btn" aria-label="Refresh users" onClick={() => refetch()}>
          <RefreshCw size={18} />
        </button>
      </div>
      {message && (
        <p role="status" className="alert success">
          {message}
        </p>
      )}
      {isPending ? (
        <p role="status">Loading users…</p>
      ) : error ? (
        <p role="alert" className="alert danger">
          {errorMessage(error, "Unable to load users.")}
        </p>
      ) : (
        data && (
          <>
            {!data.users.length ? (
              <p className="empty">No matching users.</p>
            ) : (
              <ul className="panel users">
                {data.users.map((user) => (
                  <li key={user.id}>
                    <div>
                      <strong>{user.name}</strong>
                      <p className="muted">{user.email}</p>
                    </div>
                    <span className="stock">{user.role}</span>
                    <button
                      className="icon"
                      aria-label={`Edit ${user.email}`}
                      onClick={() => setDialog({ mode: "edit", user })}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      className="icon"
                      aria-label={`Delete ${user.email}`}
                      onClick={() => {
                        remove.reset();
                        setDialog({ mode: "delete", user });
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} pages={data.totalPages} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
