# EventHive API

EventHive is a REST API for an event booking platform. Organizers publish events with a limited number of seats, and attendees book tickets for them. The API handles signup and login with JWT authentication, event management, seat-aware booking, and cancellation.

## Tech Stack

- **Runtime:** Node.js with TypeScript (ESM)
- **Framework:** Express 5
- **Database:** PostgreSQL (via `pg`)
- **Validation:** Zod
- **Auth:** JWT (`jsonwebtoken`) and bcrypt password hashing (`bcryptjs`)
- **Build:** tsup, run with tsx in development
- **Deployment:** Vercel (`vercel.json` routes all requests to `dist/server.js`)

## Project Structure

```text
src/
├── app.ts                 # Express app, CORS, routes, error handler
├── server.ts              # Initializes the DB and starts the HTTP server
├── config/
│   ├── db.ts              # PostgreSQL pool and table creation
│   └── env.ts             # Environment variable loading
├── middleware/
│   ├── auth.ts            # JWT verification and role checks
│   └── error.ts           # Global error handler
├── modules/
│   ├── auth/              # Signup and login
│   ├── event/             # Event CRUD
│   └── booking/           # Ticket booking and cancellation
├── types/                 # Shared types
└── utils/                 # AppError, sendResponse, validate
```

## Getting Started

### Prerequisites

- Node.js (a current LTS release)
- A PostgreSQL database (local or hosted, such as Neon or Supabase)

### Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/Shazed94/programming-hero-level2-batch-8.git
   cd programming-hero-level2-batch-8
   npm install
   ```

2. Create a `.env` file in the project root based on `.env.example`:

   ```bash
   cp .env.example .env
   ```

3. Start the development server (watch mode):

   ```bash
   npm run dev
   ```

   The tables `users`, `events`, and `bookings` are created automatically on startup if they don't exist.

### Environment Variables

`.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://<username>:<password>@<host>:<port>/<database>?sslmode=require
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=1h
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | Yes | — | Port the server listens on |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_SECRET` | Yes | — | Secret used to sign and verify JWTs. Use a long random string. |
| `JWT_EXPIRES_IN` | No | `1h` | Token lifetime, for example `1h` or `7d` |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start in watch mode with tsx |
| `npm run build` | Compile to `dist/` with tsup |
| `npm start` | Run the compiled build (`node dist/server.js`) |

## Conventions

**Base URL:** `/api/v1`

**Authentication:** Protected routes require a JWT in the `Authorization` header:

```http
Authorization: Bearer <token>
```

**Roles:** Every user is either `attendee` or `organizer`.

| Role | Permissions |
| --- | --- |
| `attendee` | Book tickets, view own bookings, cancel own bookings |
| `organizer` | Everything an attendee can do, plus create, update, and delete own events |

Organizers can't book their own events.

**Success response:**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {}
}
```

**Error response:**

```json
{
  "success": false,
  "message": "Event not found",
  "errors": [{ "field": "unknown", "message": "Event not found" }]
}
```

**Common status codes:**

| Code | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 400 | Validation error or business rule violation |
| 401 | Missing or invalid token, or role not permitted |
| 403 | Authenticated but not the owner of the resource |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate email or already-cancelled booking |
| 500 | Internal server error |

## API Endpoints

### Health Check

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | No | Returns a plain-text greeting confirming the server is up |

### Auth

#### `POST /api/v1/auth/signup`

Register a new user.

**Body:**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | Yes | |
| `email` | string | Yes | Must contain `@` |
| `password` | string | Yes | |
| `role` | string | Yes | `attendee` or `organizer` |

```json
{
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "password": "secret123",
  "role": "organizer"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com",
    "role": "organizer",
    "created_at": "2026-01-10T09:00:00.000Z",
    "updated_at": "2026-01-10T09:00:00.000Z"
  }
}
```

**Errors:** `400` missing fields or email without `@`, `409` email already registered.

#### `POST /api/v1/auth/login`

Authenticate and receive a JWT.

**Body:**

```json
{
  "email": "ayesha@example.com",
  "password": "secret123"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Ayesha Rahman",
      "email": "ayesha@example.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` missing credentials, `401` invalid email or password.

### Events

#### `GET /api/v1/events`

List all events, newest first. Public.

**Query parameters:**

| Name | Type | Description |
| --- | --- | --- |
| `search` | string | Optional. Case-insensitive match against title and description. |

Example: `GET /api/v1/events?search=music`

**Response `200`:** an array of event objects.

#### `GET /api/v1/events/:id`

Get one event with its organizer's public details. Public.

**Response `200`:**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 3,
    "title": "Node.js Meetup",
    "description": "Talks on backend performance",
    "category": "Tech",
    "date": "2026-06-20T18:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 100,
    "available_seats": 72,
    "price": "500.00",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Ayesha Rahman", "email": "ayesha@example.com" },
    "created_at": "2026-01-10T09:30:00.000Z",
    "updated_at": "2026-01-12T14:00:00.000Z"
  }
}
```

**Errors:** `400` invalid ID, `404` event not found.

#### `POST /api/v1/events`

Create an event. Requires role `organizer`.

**Body:**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | string | Yes | |
| `description` | string | Yes | |
| `category` | string | Yes | |
| `date` | string | Yes | Any format parseable by `Date.parse`, such as ISO 8601 |
| `location` | string | Yes | |
| `total_seats` | integer | Yes | Greater than 0 |
| `price` | number | Yes | 0 or greater, at most 2 decimal places |

```json
{
  "title": "Node.js Meetup",
  "description": "Talks on backend performance",
  "category": "Tech",
  "date": "2026-06-20T18:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 100,
  "price": 500
}
```

**Response `201`:** the created event. `available_seats` starts equal to `total_seats`.

#### `PATCH /api/v1/events/:id`

Update an event. Requires role `organizer` and ownership of the event. Send any subset of the create fields; at least one is required.

If `total_seats` is changed, `available_seats` is recalculated as `total_seats` minus confirmed tickets already sold.

**Errors:** `400` no fields provided, or `total_seats` lower than tickets already sold. `403` not the owner. `404` event not found.

#### `DELETE /api/v1/events/:id`

Delete an event. Requires role `organizer` and ownership of the event. An event can't be deleted while it has confirmed bookings.

**Response `200`:** `data` is `null`.

**Errors:** `400` the event has confirmed bookings, `403` not the owner, `404` event not found.

### Bookings

#### `POST /api/v1/bookings`

Book tickets for an event. Requires a valid token (`attendee` or `organizer`).

**Body:**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `event_id` | integer | Yes | Greater than 0 |
| `tickets_booked` | integer | Yes | Greater than 0 |

```json
{
  "event_id": 3,
  "tickets_booked": 2
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 10,
    "event_id": 3,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "confirmed",
    "created_at": "2026-01-15T10:00:00.000Z",
    "updated_at": "2026-01-15T10:00:00.000Z"
  }
}
```

**Errors:** `400` invalid body, event has already passed, or not enough seats. `403` organizer booking their own event. `404` event not found.

#### `GET /api/v1/bookings`

List the authenticated user's bookings, newest first. Requires a valid token.

**Response `200`:**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 10,
      "event": {
        "id": 3,
        "title": "Node.js Meetup",
        "date": "2026-06-20T18:00:00.000Z",
        "location": "Dhaka"
      },
      "tickets_booked": 2,
      "total_price": "1000.00",
      "status": "confirmed",
      "created_at": "2026-01-15T10:00:00.000Z"
    }
  ]
}
```

#### `PATCH /api/v1/bookings/:id/cancel`

Cancel your own booking. Requires a valid token. Seats are returned to the event.

Bookings can only be cancelled before the event starts.

**Errors:** `400` the event has already started, `403` booking belongs to another user, `404` booking not found, `409` booking already cancelled.

## Error Handling

Errors thrown by the app are returned in the standard error shape. Validation errors come from Zod and report the first failing rule. Unexpected errors return `500`.

## Links

| Resource | URL |
| --- | --- |
| GitHub repository | https://github.com/Shazed94/programming-hero-level2-batch-8 |
| Live deployment | https://eventhive-flame-eta.vercel.app/ |
| Interview video | https://drive.google.com/drive/folders/1F3NCGtHDkEftE9AEt-M5lbXaSC_lvHh6?usp=sharing |

## Deployment

The app is deployed on Vercel. `vercel.json` builds `dist/server.js` with `@vercel/node` and routes every request to it. Set `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in the Vercel project's environment variables.
