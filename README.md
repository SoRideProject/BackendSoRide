# SoRIDE / SIIT Carpool starter

Node.js + Express + `mysql2/promise` starter for a fresh `siit_carpool` database. Requires Node.js 18+ and MySQL 8+.

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env`. Set MySQL values, `GOOGLE_CLIENT_ID`, `SIIT_ALLOWED_DOMAIN`, and a long random `JWT_SECRET`. Keep `.env` private.
3. Import `sql/schema.sql` into MySQL, for example `mysql -u root -p < sql/schema.sql`. It creates the database and starter tables. For an existing ERD/database, adapt SQL and controller column names instead of importing over it.
4. In Google Cloud Console, create a **Web application** OAuth client. Add `http://localhost:3000` to **Authorized JavaScript origins**. Put its client ID in `.env`. If you change `PORT`, use the matching origin. Configure OAuth consent and test users as needed.
5. Run `npm run dev`, then open `http://localhost:3000`.

## Browser flow

The home page and available ride list are public. A visitor can open the site and browse rides without signing in. Google Sign-In opens only when the visitor clicks **Sign in**, **Book ride**, or **My bookings**. If the visitor starts by clicking **Book ride**, the page continues that booking automatically after sign-in succeeds. The backend still protects booking and member endpoints with bearer-token authentication.

The Google button sends an ID token to `POST /auth/google`. The backend verifies it with Google, checks its audience, verified email and hosted domain, then links it to Student. **Google does not provide a SIIT student ID.** This demo asks for a 10-digit ID; that claim is not independently verified. Add an institutional roster or approval step before relying on it for real accounts. Never place a Google client secret or MySQL password in frontend files.

## API starter

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/google` | Sign in with `{credential, student_id}`; returns 2-hour bearer token |
| GET/PATCH | `/students/me` | View/update own student profile |
| POST/GET | `/drivers`, `/drivers/me` | Apply as driver/view own profile |
| POST/GET | `/vehicles`, `/vehicles/mine` | Add/view own vehicles |
| GET/POST | `/rides` | Browse/open rides |
| PATCH | `/rides/:id/cancel` | Cancel own ride |
| POST | `/rides/:id/bookings` | Book seats atomically; body `{number_of_seats}` |
| GET/PATCH | `/bookings/mine`, `/bookings/:id/cancel` | View/cancel own bookings |
| POST/GET | `/payments`, `/payments/mine` | Create/view payments |
| PATCH | `/payments/:id/paid` | Driver marks own pending payment paid (demo only) |

Protected requests need `Authorization: Bearer <token>`. Registering a Driver creates `pending` status. An administrator must set it to `approved` in MySQL before that driver can add vehicles and rides; there is no admin API in this starter.

Booking locks the Ride row with `SELECT ... FOR UPDATE`, inserts Booking and decrements seats in one transaction. Cancellation restores seats in a transaction. Payment `paid` status is **manual demo state**, not proof of a bank transfer. Add trusted payment confirmation and refund handling before production use. This starter uses JWT without revocation and has no deployment configuration.
