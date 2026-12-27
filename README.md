# GoBooker

A concert booking app. Admins add concerts, and signed-in users pick a seat on a map and book it. Two people can never book the same seat, however close together they click.

- **Backend:** Go API in [backend/](backend/)
- **Frontend:** Next.js app in [frontend/](frontend/)
- **Database:** a three-node CockroachDB cluster in Docker Compose

## Run locally

1. Start the database and the API. Tables are created at startup.

   ```bash
   docker compose up --build
   ```

2. Start the frontend.

   ```bash
   cd frontend
   bun install
   bun run dev
   ```

3. Open <http://localhost:3000>. Sign in as `admin@example.com` with the password `change-me-admin` to add a concert, or create an account to book a seat. Both values are set in `docker-compose.yml` and are for local use only.

| Service | Host port |
| --- | --- |
| Frontend | `3000` |
| API | `3001` |
| CockroachDB nodes | `26257`, `26258`, `26259` |
| CockroachDB console | `8080`, `8081`, `8082` |

## How double-booking is prevented

The API does not check whether a seat is free before booking it, because two requests could both pass that check. Instead, the `bookings` table has a unique index on the seat, covering only bookings that are not cancelled:

```sql
CREATE UNIQUE INDEX bookings_one_active_per_seat
    ON bookings (seat_id) WHERE cancelled_at IS NULL;
```

The database accepts one booking and rejects the rest, and the API answers those with `409 Conflict`. This holds with any number of API servers. `TestManyUsersRaceForOneSeat` sends 40 requests for one seat at the same moment and checks that exactly one succeeds.

## API

All routes are under `/api/v1`. Every route except `health` and `auth` needs an `Authorization: Bearer <token>` header.

| Route | Who | What |
| --- | --- | --- |
| `GET /health` | anyone | Health check |
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | anyone | Accounts and sessions |
| `GET /concerts?page=&size=&location=&query=&upcoming=true` | signed in | Search name or location, soonest first |
| `GET /concerts/{id}`, `GET /concerts/{id}/seats` | signed in | One concert and its seats |
| `POST /concerts/{id}/bookings` with `{"seat_id"}` | signed in | Book a seat |
| `GET /bookings`, `DELETE /bookings/{id}` | signed in | Your own bookings |
| `POST /concerts`, `PUT /concerts/{id}`, `DELETE /concerts/{id}` | admin | Manage concerts |
| `/users` | admin | Manage accounts |

The concert catalog defaults to upcoming shows. Select **All dates** to include shows that have started. The optional API parameter `query` matches either a name or a location. The existing `location` filter still matches only locations. Omitting `upcoming` includes all dates.

Seat availability refreshes every 10 seconds. The map fits small venues automatically and supports zoom and scrolling for large ones. Picking a seat does not hold it. A booking is confirmed only after the API accepts it.

The catalog uses decorative concert photos in place of artist posters. The files in [public/shows](frontend/public/shows) use the [Unsplash License](https://unsplash.com/license). A file named `<id>.webp` comes from `https://images.unsplash.com/photo-<id>`. DM Sans and Anton are served locally via Fontsource.

## Tests

```bash
cd backend
go test ./...
```

The database tests are skipped unless `TEST_DATABASE_URL` is set. With the Compose cluster running:

```bash
TEST_DATABASE_URL="postgresql://root@localhost:26257/defaultdb?sslmode=disable" go test -p 1 ./...
```

## Configuration

The backend reads its settings from the environment or `backend/.env`. See [backend/.env.example](backend/.env.example). Set `NEXT_PUBLIC_API_URL` for the frontend if the API is not at `http://localhost:3001/api/v1`.

## Not built yet

There are no payments, no temporary seat holds, and no page for editing a concert (the API supports it).
