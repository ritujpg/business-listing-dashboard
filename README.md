# Business Listing Dashboard

A simple dashboard to explore, search, and analyse business listings from different cities and categories.

The project brings business information together in one place and presents it through charts, summaries, and a searchable directory.

## Features

- View total businesses, cities, categories, and listing sources.
- Explore business listings through interactive charts.
- Search businesses by name and filter by city, category, or source.
- Browse listings with pagination.
- View city-wise, category-wise, and source-wise summaries.
- Collect, clean, and organise business information from public directories.
- Prevent duplicate entries when adding listings.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React.js, TypeScript, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | MySQL |
| Data Collection | Requests, BeautifulSoup |
| Charts | Recharts |
| API Communication | Axios |
| Development Tools | VS Code, Git, GitHub |

## AI Development Tools

AI-assisted development tools were used during different stages of the project:

- **Google Antigravity:** Used during the initial stages of project development and implementation.
- **GitHub Copilot:** Used for coding assistance, debugging, testing, and final improvements.

## Project Structure

```text
business-listing-dashboard/
├── backend/       # Application logic and data collection
├── frontend/      # Dashboard and user interface
├── database/      # Database setup and data backup
├── scripts/       # Application startup scripts
├── package.json   # Main application commands
└── README.md
```

## Dataset

The dashboard currently contains **690 business listings** collected from two sources:

- Sulekha – 426 listings
- Hotfrog India – 264 listings

The listings cover six cities:

- Delhi
- Bangalore
- Mumbai
- Hyderabad
- Pune
- Chennai

Each listing includes the available business name, category, city, address, phone number, and source. Phone numbers are left empty when unavailable.

## Getting Started

### Requirements

- Python 3.10 or later
- Node.js 18 or later
- MySQL 8 or later

### 1. Download the project

Clone the repository and open its folder in your terminal.

### 2. Install dependencies

From the main project folder:

```powershell
npm install
npm --prefix frontend install
```

Set up the backend:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location ..
```

### 3. Configure the database

Create the local environment files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Update `backend/.env` with your local MySQL username, password, host, and database name.

The application expects a database named `honeybee_db` with a table named `listing_master`.

Two SQL files are available in the database folder:

- `listing_master.sql` – Creates the database table structure.
- `business_listing_dump.sql` – Contains a backup of the existing 690 listings.

Use these files only when setting up a new or empty database. Do not import them into an already populated database.

### 4. Run the application

Make sure MySQL is running. From the main project folder, execute:

```powershell
npm run dev
```

This starts the frontend and backend together.

- **Dashboard:** http://127.0.0.1:5173
- **API Documentation:** http://localhost:8000/docs

Press `Ctrl + C` in the terminal to stop the application.

## API Features

| API | Purpose |
|---|---|
| `GET /health` | Check application status |
| `GET /health/db` | Check database connection |
| `GET /api/dashboard/summary` | View overall listing totals |
| `GET /api/dashboard/city-counts` | View city-wise counts |
| `GET /api/dashboard/category-counts` | View category-wise counts |
| `GET /api/dashboard/source-counts` | View source-wise counts |
| `GET /api/listings` | Search, filter, and browse listings |
| `POST /api/listings/bulk` | Add multiple listings securely |

The bulk-add API requires an access key configured locally. It remains disabled if the key is not configured.

## Testing

To run backend tests:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m unittest discover -v -p "test_*.py"
```

To check the frontend build:

```powershell
Set-Location frontend
npm run build
```

## Data Collection

Business information is collected from permitted public directory pages using a Python-based collection process.

The process checks website access rules, cleans the collected information, validates required fields, and removes duplicates before saving records.

Some websites may restrict access or change their page structure. Blocked pages are skipped rather than bypassing restrictions.

## Challenges and Limitations

- Some business directories restrict automated access.
- Website changes may affect data collection.
- Some listings do not provide phone numbers or complete addresses.
- Duplicate detection depends on business name, city, and source.
- Live website access and remote database connections may require additional verification.

## Future Improvements

- Add more permitted business listing sources.
- Expand the number of cities and categories.
- Improve duplicate detection and data quality.
- Add more dashboard insights and reporting options.