# Event Ticket Booking System

Full-stack Event Ticket Booking System (**Stub & Stage**) built with strict Red-Green Test-Driven Development (TDD), Django REST Framework, PostgreSQL, React, TypeScript, Tailwind CSS, and shadcn/ui.

## 1. Overview & Features

- **JWT Authentication & Roles:** User registration (`is_admin` always `false`), login returning `access` and `refresh` JWTs, automatic `401` token refresh with concurrent-request deduplication in the frontend API client, and role-based access control (`IsAdminRole`).
- **Upcoming Events Dashboard:** Lists upcoming events ordered chronologically with editorial ticket-stub cards, date blocks, seat counts, and disabled `Book` controls when an event is sold out or has already started.
- **Event Search & Filtering:** Server-side filtering by `name`, `venue`, `category`, `date_from`/`date_to`, and `min_price`/`max_price`.
- **Atomic Ticket Booking:** Interactive ticket-count stepper dialog with live total calculation; backend executes inside `transaction.atomic()` with `select_for_update()`, snapshots `total_price`, and decrements `seats_available`.
- **My Bookings & Cancellation:** Ticket wallet with `All` / `Confirmed` / `Cancelled` status tabs and an `AlertDialog`-confirmed cancellation flow that restores seats atomically (owner-only, before event start, single cancellation only).
- **Admin Box Office UI:** Admin-only `/admin` view to create, edit, and delete events (with confirmation dialog) and add seats atomically.

## 2. Tech Stack

- **Backend:** Python 3.12, Django, Django REST Framework, `djangorestframework-simplejwt`, `django-cors-headers`, `django-filter`, `psycopg[binary]`, `dj-database-url`, `python-dotenv`, PostgreSQL (Neon), `pytest`, `pytest-django`, `pytest-cov`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix UI), Lucide React, Sonner, React Router, Poppins (Google Fonts), Vitest, Testing Library, jsdom

## 3. Project Structure

```text
.
├── AGENTS.md                 # Project rules, TDD workflow, and architecture constraints
├── backend/
│   ├── API.md                # REST API contract
│   ├── TEST_REPORT.txt       # Latest pytest --cov output
│   ├── requirements.txt      # Python dependencies
│   ├── pytest.ini            # Pytest + coverage configuration
│   ├── .env.example          # Backend environment template (placeholders only)
│   ├── config/               # Django settings, URLs, exception handler, validators
│   ├── users/                # Custom User model (is_admin), auth views/services, JWT refresh
│   ├── events/               # Event model, CRUD/search/add-seats services & views
│   ├── bookings/             # Booking model, atomic book/cancel/list services & views
│   └── tests/                # Pytest test suite (auth, events, bookings, CORS, permissions)
├── frontend/
│   ├── TEST_REPORT.txt       # Latest Vitest + Vite build output
│   ├── package.json          # Node dependencies and scripts
│   ├── .env.example          # Frontend environment template
│   ├── index.html            # Loads Google Fonts Poppins
│   └── src/
│       ├── components/       # Navbar, ticket cards, filters, booking/admin dialogs, shadcn/ui
│       ├── context/          # AuthContext & session expiration listener
│       ├── lib/              # apiRequest (with 401 refresh-retry), formatters, utils
│       ├── pages/            # Login, Register, Events, MyBookings, Admin pages
│       └── test/             # Vitest specs + jsdom polyfill setup
└── prompts/
    └── antigravity/          # Raw, credential-redacted AI session transcripts (.jsonl)
```

## 4. Backend Setup

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

Fill `backend/.env` with your own values (never commit `.env`):

```dotenv
SECRET_KEY=replace-with-32-plus-char-random-secret
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require&channel_binding=require
TEST_DATABASE_URL=postgresql://USER:PASSWORD@TEST_HOST/TEST_DBNAME?sslmode=require&channel_binding=require
```

Run migrations, create an admin user, and start the API server:

```bash
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver
```

> **Admin accounts:** Public registration (`POST /api/auth/register`) always sets `is_admin=false`. Admin accounts are created via `manage.py createsuperuser` (which sets `is_admin=True` via the custom `UserManager`) or the Django admin panel.

Run the backend test suite with coverage:

```bash
.venv/bin/pytest --cov
```

## 5. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

`frontend/.env` configures the backend API base URL (defaults to `http://localhost:8000/api` if omitted):

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api
```

Development, test, and production build commands:

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm test         # Run Vitest suite
npm run build    # Type-check and build production bundle
```

## 6. API Endpoints

Base URL: `/api`. All `/api/events*` and `/api/bookings*` endpoints require `Authorization: Bearer <access_token>`. Error responses return `{"error": "<message>"}` (plus `"details"` for field validation errors). Full details are in [backend/API.md](backend/API.md).

| Method | Endpoint | Access | Purpose | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register standard user (`is_admin=false`) | `201`, `400` |
| `POST` | `/api/auth/login` | Public | Authenticate and issue `access` + `refresh` JWTs | `200`, `401` |
| `POST` | `/api/auth/refresh` | Public | Exchange valid `refresh` token for new `access` token | `200`, `400`, `401` |
| `GET` | `/api/events` | Authenticated | List upcoming events (`date_time > now`) | `200`, `401` |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, date/price range | `200`, `400`, `401` |
| `POST` | `/api/events` | Admin | Create an event | `201`, `400`, `401`, `403` |
| `PUT` | `/api/events/:id` | Admin | Update event details | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/events/:id` | Admin | Delete an event | `204`, `401`, `403`, `404` |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats (`{"seats": N}`) | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book tickets (`{"tickets": N}`) | `201`, `400`, `401`, `404` |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings | `200`, `401` |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Atomically cancel booking & restore seats | `200`, `400`, `401`, `403`, `404` |

## 7. Business Rules & Verification

| Rule | Enforcement | Tests |
| :--- | :--- | :--- |
| Unique `event_code` | `Event.event_code` unique field + duplicate check in `create_event` / `update_event` | `test_events_create.py`, `test_events_update_delete.py` |
| Whole-number `tickets >= 1` and `<= seats_available` | `validate_positive_whole_number` + `seats_available` check inside `transaction.atomic()` + `select_for_update()` | `test_bookings_book.py`, `booking-dialog.test.tsx` |
| No booking on past events | `event.date_time <= timezone.now()` check in `book_tickets`; `Book` disabled in UI | `test_bookings_book.py`, `events-dashboard.test.tsx` |
| Immutable price snapshot & status | `Booking.total_price = event.ticket_price * tickets` saved at booking time | `test_bookings_book.py`, `test_bookings_me.py` |
| Owner-only pre-start single cancellation | Ownership (`403`), double-cancel (`400`), and past-event (`400`) checks inside `transaction.atomic()` + `select_for_update()` | `test_bookings_cancel.py`, `my-bookings.test.tsx` |
| Protected endpoints & Admin RBAC | `IsAuthenticated` default + `IsAdminRole` permission; frontend `AdminRoute` & `apiRequest` 401 refresh/logout | `test_permissions_matrix.py`, `admin-ui.test.tsx`, `api-refresh.test.tsx` |
| Unchanged seats on rejected requests | Validation & state checks raise `ServiceError` before saving or inside atomic rollback | `test_bookings_book.py`, `test_bookings_cancel.py`, `test_events_add_seats.py` |

## 8. Test Reports

- **Backend (`pytest --cov`):** **71 passed** in `264.57s`, **98% coverage** (`996` statements, `16` missed). Full report: [backend/TEST_REPORT.txt](backend/TEST_REPORT.txt).
- **Frontend (`npm test` & `npm run build`):** **9 test files, 20 passed** in `18.60s`; production build passed in `1.31s`. Full report: [frontend/TEST_REPORT.txt](frontend/TEST_REPORT.txt).

## 9. Screenshots

### Login
![Login screen](docs/screenshots/01-login..png)

### Register
![Register screen](docs/screenshots/02-register.png)

### Events Dashboard
![Upcoming events dashboard](docs/screenshots/03-dashboard.png)

### Search & Filters
![Event search and filters](docs/screenshots/04-search-filters.png)

### Booking Dialog
![Booking dialog with ticket stepper](docs/screenshots/05-booking-dialog.png)

### My Bookings
![My Bookings ticket wallet](docs/screenshots/06-my-bookings.png)

### Admin Box Office
![Admin Box Office management table](docs/screenshots/07-admin.png)

### Mobile Navigation & Responsive View
![Mobile responsive view](docs/screenshots/08-mobile.png)

## 10. My AI Usage

- **Tools used:** Antigravity with Gemini for code generation under the project rules in [AGENTS.md](AGENTS.md), and Claude for planning and prompt writing.
- **Workflow:** I defined the requirements and rules in `AGENTS.md`, AI generated failing tests first (`test:`) followed by minimal implementations (`feat:`) step by step under strict Red-Green TDD, and I reviewed and verified each stage.
- **Co-authorship & Transcripts:** AI-assisted commits include the `Co-authored-by: Antigravity <antigravity@example.com>` trailer, and the raw session logs are stored in `prompts/antigravity/`.
- **Credential Incident Handling:** During an earlier step, database credentials were pasted into conversation transcripts; I rotated those credentials in Neon, rewrote local commit trailers where needed, and redacted credentials, hostnames, local paths, and personal email from the exported `.jsonl` files in `prompts/antigravity/`.

### My reflection

- TODO: Write my personal reflection here in my own words on how AI tools impacted my workflow, what worked well, and what required manual verification.

## 11. Known Limitations

- Row-level locking (`select_for_update()`) in booking, cancellation, and seat addition is verified functionally in tests rather than under multi-threaded load/stress testing.
- Frontend Vitest specs mock `fetch`; end-to-end browser verification against a live Django + Vite run is manual.
- `vite build` emits one client bundle (`505.29 kB`) slightly above Vite's 500 kB chunk-size warning (`React.lazy` route splitting is not configured).
- No payment gateway, interactive seat-map picker, or email verification flow is included (out of kata scope).
- `SimpleJWT` uses the `SECRET_KEY` length from `.env`; short development keys trigger `InsecureKeyLengthWarning` in tests until replaced with a 32+ byte production key.
