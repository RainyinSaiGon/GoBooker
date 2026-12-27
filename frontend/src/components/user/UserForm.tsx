import { errorMessage, type User, useCreateUser, useUpdateUser } from "@/hooks";
import { Modal } from "../Controls";

export default function UserForm({
  user,
  onDismiss,
  onSaved,
}: {
  user: User | null;
  onDismiss: () => void;
  onSaved: () => void;
}) {
  const create = useCreateUser({ onSuccess: onSaved });
  const update = useUpdateUser({ onSuccess: onSaved });
  const action = user ? update : create;

  return (
    <Modal title={user ? "Edit user" : "Add user"} onDismiss={onDismiss} busy={action.isPending}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const data = {
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")) || undefined,
          };
          if (user) update.mutate({ id: user.id, data });
          else create.mutate(data);
        }}
      >
        {action.isError && (
          <p className="alert danger" role="alert">
            {errorMessage(action.error, "Unable to save user.")}
          </p>
        )}
        <label>
          Name
          <input name="name" defaultValue={user?.name} required />
        </label>
        <label>
          Email address
          <input name="email" type="email" defaultValue={user?.email} required />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            required={!user}
            minLength={8}
            placeholder={user ? "Leave blank to keep current password" : "At least 8 characters"}
          />
        </label>
        <button className="btn primary wide" disabled={action.isPending}>
          {user ? "Save changes" : "Create user"}
        </button>
      </form>
    </Modal>
  );
}
