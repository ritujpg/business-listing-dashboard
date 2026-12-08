# Business Listing Dashboard

A full-stack application for browsing, searching, and analyzing business listings across cities and categories. The dashboard presents business totals, listing coverage charts, and a filterable, paginated directory. Its existing MySQL dataset contains 690 business listings.

## Features

- Overview cards for total businesses, cities, categories, and listing sources.
- City-, category-, and source-based charts and drill-down views.
- Listing search, pagination, and city/category/source filters.
- Health checks, validated request schemas, and duplicate-safe bulk submissions.
- A scraper and cleaning pipeline for permitted public directory pages.

## Project structure

```text
business-listing-dashboard/
├── backend/
│   ├── routes/                 # FastAPI listing and dashboard routes
│   ├── scraper/                # Collection and data-cleaning pipeline
│   ├── database.py             # MySQL connections and parameterized queries
│   ├── main.py                 # FastAPI application and CORS configuration
│   ├── models.py               # Database table name
│   ├── schemas.py              # Pydantic request/response models
│   ├── requirements.txt
│   ├── configure_env.py        # Local hidden-password setup helper
│   └── test_*.py               # Unit, integration, and fixture-based tests
├── database/
│   ├── listing_master.sql      # Schema-only setup for a new database
│   └── business_listing_dump.sql # Full schema and 690-row snapshot
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── .env.example
├── DEMO_SCRIPT.md
└── README.md
```

The application uses React and TypeScript, FastAPI, and direct parameterized SQL through `mysql-connector-python`. It does not use SQLAlchemy or another ORM.

## Technology

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Axios, Lucide React
- **Backend:** Python 3.10+, FastAPI, Pydantic, Uvicorn, `mysql-connector-python`
- **Collection:** Requests, BeautifulSoup4, `urllib.robotparser`
- **Database:** MySQL 8+, database `honeybee_db`, table `listing_master`

## Architecture

```text
Public directory pages
    -> robots.txt check and rate-limited scraper
    -> HTML extraction, normalization, validation, in-memory deduplication
    -> parameterized MySQL INSERT IGNORE (only when the scraper is run without --dry-run)

MySQL listing_master
    -> FastAPI routes and parameterized SELECT queries
    -> React hooks and Axios API client
    -> Overview, listings, and analytics screens
```

The backend is organized into `routes/` for the HTTP API, `database.py` for MySQL configuration and queries, `schemas.py` for Pydantic validation, and `scraper/` for collection and cleaning. The frontend separates pages, reusable components, hooks, API services, and shared TypeScript types.

## Requirements

- Python 3.10 or later and pip
- Node.js 18 or later and npm
- MySQL 8 or later, with an existing `honeybee_db.listing_master` table
- MySQL command-line client (`mysql`) if you need to initialize or restore a database from a SQL file

## MySQL setup and SQL imports

Two SQL files are provided:

- `database/listing_master.sql` creates the database and table schema only; it contains no business rows.
- `database/business_listing_dump.sql` contains the table schema and a full snapshot of 690 existing rows.

Use the schema-only script when setting up a new, empty database without records. From the project root in PowerShell, replace `YOUR_MYSQL_USER` with a MySQL account that has the required privileges:

```powershell
cmd /c "mysql --user=YOUR_MYSQL_USER --password < database\listing_master.sql"
```

To restore the full snapshot, use a separate new or empty MySQL instance/database:

```powershell
cmd /c "mysql --user=YOUR_MYSQL_USER --password < database\business_listing_dump.sql"
```

The MySQL client prompts for the password; do not put it in the command. The full dump creates the schema and inserts its snapshot rows. **Do not import either file into the existing populated `honeybee_db`**; the application needs no schema setup or migration for normal operation. Do not run both scripts for the same fresh database.

## Installation and configuration

### Backend

From the project directory in PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend\.env` locally and set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. Use a dedicated least-privilege MySQL account; missing user/password values fail closed. For non-local MySQL hosts, set `DB_SSL_CA` to the trusted CA certificate path; the connector verifies the certificate and host identity. Loopback MySQL is allowed without TLS for local development.

Set `BULK_INSERT_API_KEY` to a randomly generated secret to enable the bulk-write endpoint. Generate one locally with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

The value is read from the ignored `.env` file and must never be committed or shared. If it is unset, bulk submissions remain disabled. Never commit or share `.env` files; Git ignores them.

Create the virtual environment and install the backend dependencies:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

`CORS_ORIGINS` can be set in `backend\.env` as a comma-separated list. Its default allows the Vite development server on localhost.

### Frontend

The frontend reads `VITE_API_BASE_URL` from `frontend\.env`. Its example value points to the local FastAPI server at `http://localhost:8000`. Change it only when the backend is served at a different address.

Install frontend dependencies from the project directory:

```powershell
Set-Location frontend
npm install
```

Set `VITE_API_BASE_URL` in `frontend\.env` if the backend is not at `http://localhost:8000`.

### Existing database safety

The schema script is for a new database and the full dump is for restoring into a separate empty database. **Do not import either into the existing populated database.** This project does not require migrations for normal operation. The dashboard reads existing records; its scraper and bulk API can add rows, so do not run a write operation against a production database unless that is explicitly intended.

## Run the application

From the project root, install the root process runner and frontend dependencies once:

```powershell
npm install
npm --prefix frontend install
```

The backend virtual environment is `backend\.venv`. If it has not been created yet, set it up once:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location ..
```

Start the MySQL service, FastAPI backend, and Vite frontend together from the project root:

```powershell
npm run dev
```

The startup script checks Windows service `MySQL80` and attempts to start it if needed. If Windows denies permission, open PowerShell as Administrator, run `Start-Service -Name 'MySQL80'`, then retry. The script does not stop MySQL when the application exits.

The launcher binds the frontend's existing Vite CLI to `127.0.0.1:5173`, which matches the existing local CORS configuration, and runs Uvicorn using `backend\.venv\Scripts\python.exe` with `backend\main.py` as the application module. It supervises these direct processes to avoid leaving shell-wrapper processes running on shutdown. If port 5173 is already in use, stop the other local frontend process and retry. Press **Ctrl+C** once to stop the frontend and backend together. MySQL remains running.

Open `http://127.0.0.1:5173`. FastAPI's interactive API documentation is at `http://localhost:8000/docs`.

For manual startup or troubleshooting, run the backend from `backend`:

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal, run the existing frontend dev script:

```powershell
Set-Location frontend
npm run dev
```

For a production frontend bundle, run `npm run build` in `frontend`; serve the generated `frontend/dist/` with your chosen static web server.

## Verify and test

Run the backend unit tests from `backend`:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -v -p "test_*.py"
```

The scraper and database utility tests use fixture inputs and mocked persistence; they do not make public web requests or write to MySQL. `python test_db.py` is a read-only connectivity and row-count check. The application health endpoint `GET /health/db` also performs a lightweight read-only query.

Run the frontend type-check and production build from `frontend`:

```powershell
npm run build
```

## Scraping and data handling

The scraper targets Sulekha and Hotfrog India pages for selected Indian cities and business categories. Before fetching a listing URL, it checks the site's `robots.txt`; it uses a descriptive user agent, request timeouts, and a configurable delay. A source may block or change its page structure; blocked pages are skipped rather than bypassed.

Extracted records pass through `scraper/data_cleaner.py`, which trims and normalizes text, maps known city/category aliases, validates required fields, cleans optional phone/address values, and removes duplicates in memory. The database has a unique key on business name, city, and source prefixes. Persistence uses parameterized `INSERT IGNORE` statements and reports rows inserted versus duplicates skipped.

Use the scraper's `--dry-run` option to collect and clean records without database inserts. The optional `--allow-sample-fallback` flag is disabled by default; it generates explicitly labelled synthetic records and should not be enabled when working with the real dataset. A normal scraper run can write records to MySQL. Do not run it against the existing database unless adding new scraped records is specifically intended.

Example dry run (may make requests to the configured public sources):

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m scraper.scraper --dry-run --target 600
```

The scraper's HTML selectors are source-layout dependent and may need maintenance if a site changes its pages. Follow the source's terms and access policies as well as `robots.txt`; stop collection if a source blocks requests.

## API reference

All routes are served by FastAPI on port `8000`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Application health without a database query |
| `GET` | `/health/db` | Read-only database connectivity check |
| `GET` | `/api/dashboard/summary` | Listing total and distinct city/category/source totals |
| `GET` | `/api/dashboard/city-counts` | Counts grouped by city |
| `GET` | `/api/dashboard/category-counts` | Counts grouped by category |
| `GET` | `/api/dashboard/source-counts` | Counts grouped by source |
| `GET` | `/api/listings` | Paginated listings with optional search and filters |
| `POST` | `/api/listings/bulk` | Authenticated bulk insert; skips duplicates |

`GET /api/listings` accepts `page` (1-based, default 1), `page_size` (1-100, default 20), `search` (up to 150 characters), and exact `city`, `category`, and `source` filters. Search matches business name, address, or category. Invalid page values, overlong values, and malformed bulk payloads receive HTTP 422. Database availability errors return HTTP 503.

The shorter dashboard aliases `/api/dashboard/cities`, `/api/dashboard/categories`, and `/api/dashboard/sources` remain available for compatibility.

The bulk endpoint is a write operation and requires `Authorization: Bearer <BULK_INSERT_API_KEY>`. Do not use it as a demo/test request against the live database; test suites should mock persistence or use an isolated test database.

Example read-only requests from PowerShell:

```powershell
Invoke-RestMethod http://localhost:8000/health
Invoke-RestMethod http://localhost:8000/api/dashboard/summary
Invoke-RestMethod "http://localhost:8000/api/listings?page=1&page_size=10"
Invoke-RestMethod "http://localhost:8000/api/listings?city=Bangalore&category=Restaurants&page=1&page_size=10"
```

FastAPI Swagger UI is available at `http://localhost:8000/docs` while the backend is running. Use GET requests for a read-only demonstration; do not execute the bulk POST against the existing database.

## Dashboard walkthrough

The overview shows the key business totals, city/category/source charts, and a listings table. Visitors can open the dedicated analytics pages to explore a city, category, or source, or browse listings using search, filters, and pagination. The interface includes loading, empty, error, and retry states. See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) for a timed narration outline.

## Safe demonstration checklist

1. Configure the backend and frontend environment files, then start MySQL, FastAPI, and Vite.
2. Open the dashboard and confirm that the overview cards and charts load from the existing database.
3. Use the listings page to search, paginate, and apply city/category/source filters. A search with no matches demonstrates the empty state.
4. Open city, category, or source analytics and select a group to drill down into matching listings.
5. To demonstrate recovery, stop FastAPI and use the UI retry control, then restart it and retry. Do not use the bulk endpoint or run the scraper against a live database for a read-only demo.

## Phase 6 verification snapshot

At the start of Phase 6, read-only MySQL queries confirmed **690 rows** in `listing_master`. Source totals were Sulekha 426 and Hotfrog India 264. City totals were Delhi 129, Bangalore 128, Mumbai 123, Hyderabad 115, Pune 98, and Chennai 97. Category totals were Restaurants 178, Hotels 176, Dentists 170, Gyms & Fitness 136, and Schools 30. These are an audit snapshot, not seeded or mock records.

## Challenges and operational notes

- Scraping depends on public-site availability, access rules, and HTML selectors; successful requests do not guarantee that a page contains extractable listings.
- Prefix-based database deduplication may treat similarly named businesses as duplicates; review the unique key before changing deduplication behavior.
- Live scraping was not run during the final submission audit. The sources and pipeline are documented, but current access, page structure, and collection results have not been verified live.
- Remote MySQL TLS settings are implemented, but a live remote TLS connection was not available for verification.
- Keep credentials in ignored local `.env` files. The checked-in `.env.example` files contain placeholders only.
- No ORM is used. MySQL values are passed as connector parameters; only allowlisted grouping column names are interpolated into aggregate SQL.
- Dashboard sections load on demand to keep individual production chunks small. Check build output after dependency changes; Vite reports chunks over its 500 kB advisory threshold.

## Troubleshooting

- **Database connection fails:** confirm the MySQL service is running, the selected database and account are correct, and the local `backend\.env` values are set. Never paste passwords into shell commands or commit environment files.
- **Dashboard cannot reach the service:** start FastAPI from `backend` and confirm `frontend\.env` has the correct `VITE_API_BASE_URL`. Restart Vite after changing its environment file.
- **Browser reports a CORS error:** add the frontend origin to `CORS_ORIGINS` in `backend\.env`, then restart FastAPI.
- **Bulk submissions return 503 or 401:** the endpoint is disabled until `BULK_INSERT_API_KEY` is configured; requests also need the matching bearer token. Do not expose that key in browser code or screenshots.
- **MySQL import command is unavailable:** install the MySQL command-line client and ensure `mysql` is on `PATH`. Import the full dump only into a new/empty target.

No dashboard screenshots are included in this repository.
