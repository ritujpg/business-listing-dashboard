# Business Listing Dashboard

A full-stack Business Listing Dashboard for collecting, storing, managing, and visualizing business directory records using **React (TypeScript + Tailwind CSS)**, **FastAPI**, and **MySQL** (`mysql-connector-python` with parameterized SQL queries—no ORM/SQLAlchemy).

---

## Technology Stack

### Frontend
- **React.js** (with **TypeScript** & Vite)
- **Tailwind CSS**
- **Recharts** (City, Category, and Source analytics charts)
- **Axios** (HTTP API client)
- **Lucide React** (Icons)

### Backend
- **Python 3**
- **FastAPI** & **Uvicorn**
- **Pydantic** (Request/response validation)
- **MySQL Connector/Python** (Direct parameterized SQL; no SQLAlchemy/ORM)
- **Python-dotenv**

### Database
- **MySQL** (`honeybee_db` / `listing_master`)
- **MySQL Workbench** (Recommended for schema inspection & management)

### Web Scraping
- **Python Requests**
- **BeautifulSoup4**

---

## Project Directory Structure

```text
business-listing-dashboard/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── hooks/
│   │   ├── assets/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── requirements.txt
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── listings.py
│   │   └── dashboard.py
│   └── scraper/
│       ├── __init__.py
│       ├── scraper.py
│       └── data_cleaner.py
├── database/
│   └── listing_master.sql
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.10+) and `pip`
- **MySQL Server** (8.0+ recommended) & **MySQL Workbench**

---

## Installation & Setup

### 1. Environment Variables

Copy `.env.example` to `backend/.env` (or root `.env`) and configure your MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=honeybee_db
```

For the frontend, create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://localhost:8000
```

### 2. Database Configuration (Phase 2)

Execute `database/listing_master.sql` in MySQL Workbench or the MySQL CLI to create the `honeybee_db` database and `listing_master` table.

### 3. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

FastAPI Swagger documentation is available at `http://localhost:8000/docs`.

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The React dashboard runs at `http://localhost:5173`.

---

## API Endpoints (Planned / Implemented Across Phases)

- `GET /health` — Service health check
- `POST /api/listings/bulk` — Bulk insert validated business listings *(Phase 4)*
- `GET /api/listings` — Paginated, searchable, and filterable business listings *(Phase 4)*
- `GET /api/dashboard/summary` — Total listings, cities, categories, and sources *(Phase 4)*
- `GET /api/dashboard/cities` — City-wise business counts *(Phase 4)*
- `GET /api/dashboard/categories` — Category-wise business counts *(Phase 4)*
- `GET /api/dashboard/sources` — Source-wise business counts *(Phase 4)*

---

## Web Scraping Approach

*(To be detailed upon completion of Phase 3 & Phase 7, including permitted source selection, robots.txt/rate-limit compliance, data cleaning, deduplication, and explicit handling of real vs. sample data if sources block automated requests.)*

## Challenges Faced

*(To be documented during development and finalized in Phase 7.)*
