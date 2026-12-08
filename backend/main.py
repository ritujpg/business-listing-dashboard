"""FastAPI application entry point for the Business Listing Dashboard."""

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from database import DatabaseConnectionError, check_database_health
from routes.dashboard import router as dashboard_router
from routes.listings import router as listings_router

_BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(_BACKEND_DIR / ".env")
load_dotenv(_BACKEND_DIR.parent / ".env")

app = FastAPI(
    title="Business Listing Dashboard API",
    description="REST API for collecting, storing, and visualizing business directory listings.",
    version="1.0.0",
)

raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(listings_router, prefix="/api/listings", tags=["Listings"])
app.include_router(dashboard_router, prefix="/api/dashboard", tags=["Dashboard"])


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Basic service health check endpoint."""
    return {"status": "ok", "service": "business-listing-dashboard-api"}


@app.get("/health/db", tags=["Health"])
def database_health_check() -> dict[str, object]:
    """Verify FastAPI integration with the MySQL database module."""
    try:
        db_status = check_database_health()
        return {"status": "ok", **db_status}
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
