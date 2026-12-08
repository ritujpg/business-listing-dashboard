"""Dashboard analytics API endpoints (using parameterized MySQL aggregations, no ORM)."""

from fastapi import APIRouter, HTTPException, status

from database import DatabaseConnectionError, get_dashboard_summary, get_grouped_counts
from schemas import BreakdownItem, DashboardSummary

router = APIRouter()


@router.get(
    "/summary",
    response_model=DashboardSummary,
    summary="Get dashboard overview summary",
    description="Return total business listings and distinct city, category, and source counts.",
)
def read_dashboard_summary() -> DashboardSummary:
    """Return top-level dashboard metrics from listing_master."""
    try:
        summary = get_dashboard_summary()
        return DashboardSummary(**summary)
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while loading summary.",
        ) from exc


@router.get(
    "/city-counts",
    response_model=list[BreakdownItem],
    summary="Get city-wise business counts",
    description="Return business listing counts grouped by city, ordered descending by count.",
)
@router.get(
    "/cities",
    response_model=list[BreakdownItem],
    include_in_schema=False,
)
def read_city_counts() -> list[BreakdownItem]:
    """Return city-wise business listing counts."""
    try:
        rows = get_grouped_counts("city")
        return [BreakdownItem(**row) for row in rows]
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while loading city counts.",
        ) from exc


@router.get(
    "/category-counts",
    response_model=list[BreakdownItem],
    summary="Get category-wise business counts",
    description="Return business listing counts grouped by category, ordered descending by count.",
)
@router.get(
    "/categories",
    response_model=list[BreakdownItem],
    include_in_schema=False,
)
def read_category_counts() -> list[BreakdownItem]:
    """Return category-wise business listing counts."""
    try:
        rows = get_grouped_counts("category")
        return [BreakdownItem(**row) for row in rows]
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while loading category counts.",
        ) from exc


@router.get(
    "/source-counts",
    response_model=list[BreakdownItem],
    summary="Get source-wise business counts",
    description="Return business listing counts grouped by source, ordered descending by count.",
)
@router.get(
    "/sources",
    response_model=list[BreakdownItem],
    include_in_schema=False,
)
def read_source_counts() -> list[BreakdownItem]:
    """Return source-wise business listing counts."""
    try:
        rows = get_grouped_counts("source")
        return [BreakdownItem(**row) for row in rows]
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while loading source counts.",
        ) from exc
