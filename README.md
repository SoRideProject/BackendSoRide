# SoRIDE / SIIT Carpool

A student carpool application using Node.js, Express and MySQL. Students sign in with Google, request rides as passengers, and apply to become drivers. Administrators review driver applications through a separate admin interface.

## Project overview

SoRIDE is a team-built academic carpool application for SIIT students travelling to campus. It brings ride publishing, passenger requests and driver approval into one application, helping students coordinate shared journeys. It is a classroom prototype, not a production transport service.

**Technology:** JavaScript, Node.js, Express.js, MySQL, HTML and CSS. Google Sign-In establishes student identity, and JWTs authenticate protected API requests.

### Main features

- Public ride browsing and filtering by supported pickup locations.
- Driver registration, administrator approval and vehicle registration.
- Ride publishing, cancellation and journey completion.
- One-seat passenger requests with driver approval or rejection.
- Transactional booking decisions and automatic seat updates through MySQL stored procedures and triggers.
- Simulated THB 40 payments. No money is transferred or bank payment verified.

## Teamwork and individual contribution

This repository contains a collaborative project. The interface, authentication, database and backend were developed and integrated by team members; the project is not the sole work of any one contributor. Repository ownership does not indicate sole authorship.

### Boonyisa Lamoonsub - Frontend development
### Sanga Ho - UX/UI Design
### Pawerat Phapathomkub - Backend development and database design
### Matis Chinchotipun - Backend development and database design

My contribution focused on:

- Ride publishing, listing, cancellation and journey-completion APIs.
- Passenger booking requests, approval/rejection and cancellation workflows, including ownership checks and validation.
- Database work using stored procedures, triggers, transactions and row locks to keep booking status and available seats consistent.
- Admin driver-approval functionality and simulated payment workflows.
- Connecting the team's HTML/CSS/JavaScript pages to backend APIs and resolving mismatches in routes, field names and data formats.

I used OpenAI Codex to assist with implementation, debugging, code explanations and frontend–backend integration. AI assistance does not imply that the project includes an AI or machine-learning feature. The scope of verification is described under **Checks and demonstration** below.

The frontend designs and other application components were collaborative team work. See the repository's commit history for recorded changes; this contribution summary is not a complete author list.

## What I learned and would improve

The project helped me understand how relational schema design, API contracts and frontend expectations must agree. Changes such as renaming a pickup-location column or introducing pending booking approval affected SQL queries, controllers and page behavior together.

I also learned to treat booking approval and seat reservation as one transaction. Row locks coordinate competing decisions, and a trigger maintains the seat count when a booking changes status.

For a future iteration, I would:

- Agree on API request/response contracts and database migrations earlier in development.
- Add automated integration tests for approval, rejection, cancellation and payment, including competing requests for the final seat.
- Introduce CI checks covering all server and browser JavaScript files, and document a repeatable deployment process.
- Improve time-zone handling and provide isolated demo data so setup and testing are easier to reproduce.

## Requirements

- Node.js 18+ and npm, as declared in `package.json`.
- MySQL 8.0.16+ for enforced CHECK constraints.
- A Google web client ID and institutional Google accounts matching the configured domain.

Run shell commands below from the `BackendSoRide` directory.

## First-time setup

### 1. Install and configure

```sh
npm install
cp .env.example .env
```

Copy the template only on first setup; do not overwrite an existing configured `.env`.

| Variable | Value / purpose |
|---|---|
| `PORT` | HTTP port, normally `3000` |
| `DB_HOST`, `DB_PORT` | MySQL host and port |
| `DB_USER`, `DB_PASSWORD` | MySQL credentials |
| `DB_NAME` | `SoRide_carpool`, matching the supplied SQL scripts |
| `GOOGLE_CLIENT_ID` | Google web client ID |
| `SIIT_ALLOWED_DOMAIN` | Authorized institutional domain, without `@` |
| `JWT_SECRET` | A long, random signing secret |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Separate admin login credentials |

**Change `DB_NAME=siit_carpool` from the current template to `DB_NAME=SoRide_carpool`.** Keep `.env` private; it is listed in `.gitignore`.

Configure the Google web client for the application's origin, such as `http://localhost:3000`. The origin must match the port used by the app.

### 2. Install all database objects

For a fresh database, run these commands in order. Replace `root` with your MySQL user if needed:

```sh
mysql -u root -p < sql/schema.sql
mysql -u root -p SoRide_carpool < sql/Trigger.sql
mysql -u root -p SoRide_carpool < sql/SP.sql
```

In Workbench, execute the same three files in order. Select `SoRide_carpool` as the default schema before running `SP.sql`, which does not contain a `USE` statement.

These are initial setup scripts, not a reset script or migrations. They contain no seed rows and cannot be rerun unchanged over existing objects. Do not rerun `schema.sql` to update an existing stored procedure.

Verify installation:

```sql
USE SoRide_carpool;
SHOW TABLES;
SHOW TRIGGERS FROM SoRide_carpool;
SHOW CREATE PROCEDURE SoRide_carpool.sp_set_booking_status;
SELECT NOW(), @@session.time_zone;
```

Ride creation stores Thailand wall time in MySQL DATETIME, while availability checks use MySQL `NOW()`. Configure the application's MySQL sessions for Thailand time (`+07:00`) and use a matching local timezone for the Node.js server. Setting the timezone only in Workbench does not configure the app's connections.

### 3. Start the application

```sh
npm run dev
```

Or run without the development watcher:

```sh
npm start
```

- Student application: `http://localhost:3000`
- Admin login: `http://localhost:3000/admin-login.html`
- HTTP health endpoint: `http://localhost:3000/health` (does not test MySQL connectivity)

Startup requires `JWT_SECRET`, `GOOGLE_CLIENT_ID` and `SIIT_ALLOWED_DOMAIN`. Admin login additionally requires configured admin credentials.

## Updating the booking-status procedure on an existing database

Editing `sql/SP.sql` does not change the procedure already installed in MySQL. To install the approved-driver check, open the updated file in Workbench and prepare to execute it. While the demo app is not processing requests, run:

```sql
USE SoRide_carpool;
DROP PROCEDURE IF EXISTS sp_set_booking_status;
```

Then execute the entire updated `sql/SP.sql` in the same selected database. This replaces the procedure without deleting table data. If creation fails, approval requests will fail until the procedure is successfully recreated.

Verify with `SHOW CREATE PROCEDURE SoRide_carpool.sp_set_booking_status;` and confirm the definition includes `DRIVER_NOT_APPROVED`. Restart the Node.js server if it is not running with the development watcher so the updated HTTP error mapping is loaded as well.

## Accounts and roles

- **Passenger:** new Student accounts receive a Passenger profile. Active passengers request rides and manage their own bookings and demo payments.
- **Driver:** a student applies with an eight-digit driving licence number. The profile starts as `pending`; an admin approves it before the driver can add vehicles or create rides. Drivers may also book another driver's ride as passengers.
- **Admin:** logs in separately using environment-configured credentials. The admin interface lists students and trips, displays summary counts, and approves or suspends drivers. Admin credentials are not Student records.

The current system has no Developer role.

Google authentication verifies the ID token audience, verified email and hosted domain. The student ID is derived from the verified email's local part, which must be exactly ten digits; it is not taken from a request-body `student_id`.

`POST /auth/signup` creates the Student and Passenger records and asks the student to log in afterward. `POST /auth/google` returns a two-hour JWT and can also create an account for a previously unregistered valid identity. Admin tokens expire after one hour and are separate from student tokens.

## Ride and booking workflow

1. An approved driver adds a vehicle with 1-6 passenger seats, excluding the driver's seat.
2. The driver creates a future ride using their own vehicle. Offered seats cannot exceed its capacity. Current API pickups are `2B casa`, `Kave`, `Dcondo`, `Modiz` and `Rangsit Campus`; the destination is `BKD Campus`.
3. Another active passenger requests one seat. A Booking is created as `pending`. Pending requests do not reserve or subtract seats. Passengers cannot book their own ride or submit another request for the same ride, including after cancellation or rejection.
4. The ride owner approves or rejects the request through `sp_set_booking_status`. The procedure checks ownership and requires the driver to still be `approved`.
5. Approval changes the booking to `confirmed`; the trigger deducts one seat. Rejection does not change seats.
6. A confirmed passenger can create a demo payment and mark their own payment paid. The displayed amount is THB 40. The API does not transfer money or verify a bank payment.

Passengers may cancel pending or confirmed bookings before departure while the ride is open, unless the booking is already paid. Cancelling a confirmed booking restores one seat; cancelling a pending booking does not affect seats.

A driver can cancel an open ride only when it has no confirmed bookings; pending requests are cancelled with it. After departure, the owner may mark an open ride completed, expiring pending requests while retaining confirmed bookings and payments.

Vehicles can be added, listed and deleted. Deletion physically removes an owned vehicle only when no Ride references it, including historical rides. Vehicle editing is not implemented. Students can update their own phone number.

## Database, transactions and access control

The schema contains seven tables: Student, Passenger, Driver, Vehicle, Ride, Booking and Payment. Foreign keys connect related records; Booking connects passengers to rides. Unique constraints prevent duplicate plates and duplicate passenger/ride booking records.

- `sql/SP.sql` defines `sp_set_booking_status(booking_id, student_id, status)`, which changes a pending request to `confirmed` or `rejected` inside a transaction.
- The procedure checks ride ownership, current driver approval, ride availability and booking status. Confirmation also checks passenger eligibility and available seats.
- The Driver row is read using `SELECT ... FOR UPDATE`. This holds a row lock until commit or rollback, preventing a concurrent admin status update from changing the row midway through this transaction. It does not itself update data. Operations that overlap are serialized; an approval that acquires the lock first may finish before a waiting suspension.
- A pending or suspended ride owner receives `DRIVER_NOT_APPROVED`, mapped by the controller to HTTP 403 with `Approved driver profile required`. The transaction rolls back without changing the booking or seat count.
- `sql/Trigger.sql` defines `trg_booking_update_seats`, an AFTER UPDATE trigger on Booking. It deducts one seat for `pending -> confirmed` and restores one for `confirmed -> cancelled`.

Both SQL features must be installed. Without the procedure, approval fails. Without the trigger, booking transitions do not maintain seat counts correctly.

Other endpoints apply their own ownership and state checks. The approved-driver check for booking decisions is not a blanket revocation of every driver action.

## API reference

Protected student requests use `Authorization: Bearer <student-token>`. Admin endpoints use the separate admin token, except `/admin/login`.

| Method | Path | Purpose / request body |
|---|---|---|
| GET | `/health` | Public HTTP health response |
| GET | `/config` | Public Google client ID |
| POST | `/auth/signup` | Register with `{credential}` |
| POST | `/auth/google` | Sign in with `{credential}` |
| GET | `/students/me` | Read own profile |
| PATCH | `/students/me` | Update `{phone}` |
| POST | `/drivers` | Apply with `{license_no}` |
| GET | `/drivers/me` | Read own driver profile |
| POST | `/vehicles` | Add `{plate_number, model, color, seat_capacity}` |
| GET | `/vehicles/mine` | List own vehicles |
| DELETE | `/vehicles/:id` | Delete an owned vehicle not referenced by a ride |
| GET | `/rides` | Public available rides; optional `pick_up_location` query |
| POST | `/rides` | Create `{vehicle_id, pick_up_location, destination, departure_time, offered_seats}` |
| GET | `/rides/mine` | List own offered rides |
| PATCH | `/rides/:id/cancel` | Cancel own eligible ride |
| PATCH | `/rides/:id/complete` | Complete own ride after departure |
| POST | `/rides/:id/bookings` | Request one seat; no seat-count field needed |
| GET | `/rides/:id/bookings` | Ride owner reads requests |
| GET | `/bookings/mine` | Read own bookings |
| PATCH | `/bookings/:id/status` | Approved ride owner submits `{status: "confirmed"}` or `{status: "rejected"}` |
| PATCH | `/bookings/:id/cancel` | Cancel own eligible booking |
| POST | `/payments` | Create/retrieve own demo payment using `{booking_id}` |
| GET | `/payments/mine` | Read own payments |
| PATCH | `/payments/:id/paid` | Passenger marks own eligible demo payment paid |
| POST | `/admin/login` | Sign in with `{username, password}` |
| GET | `/admin/drivers` | Driver applications; `status` and optional `q` filters |
| PATCH | `/admin/drivers/:id/status` | Change status with `{status, previous_status, license_no}` |
| GET | `/admin/students` | Students; optional `q` filter |
| GET | `/admin/trips` | View trips |
| GET | `/admin/summary` | Dashboard counts |

Ride creation expects `departure_time` in the UTC ISO format produced by `Date.toISOString()`, including milliseconds and `Z`.

## Checks and demonstration

```sh
npm run check
```

This checks syntax for selected JavaScript files. It does not validate SQL, check every browser script, test database connectivity or run a complete browser workflow.

To verify the suspended-driver fix using demo data:

1. Approve a driver, create a future ride, and have a different passenger request a seat.
2. Suspend that driver using an admin session in a separate browser/profile.
3. Using the driver's still-valid token, call `PATCH /bookings/:id/status` with `{"status":"confirmed"}` for that pending request.
4. Expect HTTP 403, an unchanged pending booking and an unchanged seat count. Repeat with `rejected` to verify the same restriction.
5. Reapprove the driver and confirm the request. Expect HTTP 200, a confirmed booking and exactly one fewer available seat.

Verify before/after data in Workbench:

```sql
USE SoRide_carpool;
SELECT driver_id, student_id, driver_status FROM Driver;
SELECT vehicle_id, plate_number, model, color, seat_capacity FROM Vehicle;
SELECT ride_id, offered_seats, available_seats, ride_status FROM Ride;
SELECT booking_id, passenger_id, ride_id, booking_status FROM Booking;
SELECT payment_id, booking_id, payment_status FROM Payment;
```

For the course demo, prepare an ERD, a test case sheet and a reset script containing tables, demo rows, triggers and stored procedures. No reset script or seed data is bundled. Vehicle supports Create, Read and Delete; Update is demonstrated on other entities, such as the student's phone number. This is not a complete CRUD demonstration on Vehicle alone.

## Security and limitations

SQL queries use parameter placeholders for supplied values. Credentials are read from environment variables. The error handler returns generic or mapped messages instead of raw SQL details.

JWTs expire but there is no token revocation mechanism. Payments are demo state only; refund handling is not implemented and paid bookings cannot use normal cancellation. Syntax checks alone do not establish that Google login, MySQL and UI workflows work in a particular environment; verify them against the installed database before a demo.
