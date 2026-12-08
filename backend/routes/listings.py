"""Business listings API endpoints (using parameterized MySQL queries, no ORM)."""

import math
import os
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database import DatabaseConnectionError, bulk_insert_listings, get_paginated_listings
from schemas import (
    BulkInsertStats,
    ListingBulkRequest,
    ListingResponse,
    PaginatedListingsResponse,
)

router = APIRouter()
_bearer_scheme = HTTPBearer(auto_error=False)


def require_bulk_api_key(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> None:
    """Authorize bulk writes with a configured bearer key; disable writes when unset."""
    expected_key = os.getenv("BULK_INSERT_API_KEY", "")
    if not expected_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Bulk listing submissions are not enabled.",
        )
    if credentials is None or not secrets.compare_digest(
        credentials.credentials.encode("utf-8"),
        expected_key.encode("utf-8"),
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid submission key is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.post(
    "/bulk",
    dependencies=[Depends(require_bulk_api_key)],
    response_model=BulkInsertStats,
    status_code=status.HTTP_201_CREATED,
    summary="Bulk insert business listings",
    description=(
        "Validate a batch of business listings using Pydantic and insert them into "
        "MySQL `listing_master` while safely skipping duplicates via `uq_listing_dedup`."
    ),
)
def create_listings_bulk(payload: ListingBulkRequest) -> BulkInsertStats:
    """Validate and bulk insert business listings into MySQL."""
    records = [
        (
            item.business_name,
            item.category,
            item.city,
            item.address,
            item.phone,
            item.source,
        )
        for item in payload.listings
    ]
    try:
        inserted, duplicates_skipped = bulk_insert_listings(records)
        return BulkInsertStats(
            received=len(records),
            inserted=inserted,
            duplicates_skipped=duplicates_skipped,
        )
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while inserting listings.",
        ) from exc


@router.get(
    "",
    response_model=PaginatedListingsResponse,
    summary="Get paginated business listings",
    description="Fetch paginated business listings with optional search and city/category/source filters.",
)
def list_businesses(
    page: int = Query(default=1, ge=1, description="1-based page number"),
    page_size: int = Query(default=20, ge=1, le=100, description="Records per page (1-100)"),
    search: Optional[str] = Query(default=None, max_length=150, description="Search by name, address, or category"),
    city: Optional[str] = Query(default=None, max_length=150, description="Exact city filter"),
    category: Optional[str] = Query(default=None, max_length=150, description="Exact category filter"),
    source: Optional[str] = Query(default=None, max_length=100, description="Exact source filter"),
) -> PaginatedListingsResponse:
    """Return paginated, searchable, and filterable business listings from MySQL."""
    try:
        rows, total = get_paginated_listings(
            page=page,
            page_size=page_size,
            search=search,
            city=city,
            category=category,
            source=source,
        )
        items = [ListingResponse(**row) for row in rows]
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        return PaginatedListingsResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except DatabaseConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is unavailable while fetching listings.",
        ) from exc
