# Event Ticket Booking API

Base URL: `/api`  
Authentication: `Authorization: Bearer <access_token>` (required on all `/api/events*` and `/api/bookings*` endpoints).  
Error format: `{"error": "<message>"}` (plus `"details"` for field validation errors).

## Auth
- `POST /api/auth/register` — Register standard user (`is_admin` is always `false`).
  - Body: `{"username": "...", "email": "...", "password": "..."}` (`email` optional)
  - `201`: `{"user": {"id", "username", "email", "is_admin"}, "access", "refresh"}`
  - `400`: duplicate username or missing fields
- `POST /api/auth/login` — Authenticate and receive JWT tokens.
  - Body: `{"username": "...", "password": "..."}`
  - `200`: `{"user": {"id", "username", "email", "is_admin"}, "access", "refresh"}`
  - `401`: invalid credentials
- `POST /api/auth/refresh` — Exchange a valid refresh token for a new access token.
  - Body: `{"refresh": "..."}`
  - `200`: `{"access": "..."}`
  - `400`: missing `refresh` field
  - `401`: invalid, expired, or non-refresh token

## Events (Protected)
- `POST /api/events` (Admin only) — Create event (`201`, `400` duplicate `event_code` or negative price/seats, `401`, `403`).
  - Body: `{"event_code", "name", "venue", "category", "date_time", "ticket_price", "seats_available"}`
- `GET /api/events` — List upcoming events (`date_time > now`, ordered ascending, `200`, `401`).
- `GET /api/events/search` — Search upcoming events (`200`, `400` invalid filter, `401`).
  - Query params: `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`
- `PUT /api/events/:id` (Admin only) — Update event (`200`, `400` duplicate `event_code`, `401`, `403`, `404`).
- `DELETE /api/events/:id` (Admin only) — Delete event (`204`, `401`, `403`, `404`).
- `POST /api/events/:id/add-seats` (Admin only) — Add seats atomically (`200`, `400` if `seats` is not a whole number `>= 1`, `401`, `403`, `404`).
  - Body: `{"seats": 50}`

## Bookings (Protected)
- `POST /api/events/:id/book` — Atomically book tickets (`201`, `400` invalid whole ticket count, insufficient seats, or past event, `401`, `404`).
  - Body: `{"tickets": 2}`
  - Stores snapshot `total_price = ticket_price * tickets` and `status = "confirmed"`.
- `GET /api/bookings/me` — List logged-in user's bookings (`200`, `401`).
- `POST /api/bookings/:id/cancel` — Atomically cancel owner's upcoming booking (`200`, `400` already cancelled or event started, `401`, `403` non-owner, `404`).
