"""Pydantic request and response schemas for the Business Listing Dashboard API."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class ListingBase(BaseModel):
    """Shared attributes for a business listing record."""

    business_name: str = Field(..., min_length=1, max_length=255)
    category: str = Field(..., min_length=1, max_length=150)
    city: str = Field(..., min_length=1, max_length=150)
    address: Optional[str] = Field(default=None)
    phone: Optional[str] = Field(default=None, max_length=30)
    source: str = Field(..., min_length=1, max_length=100)

    @field_validator("business_name", "category", "city", "source", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        """Trim surrounding whitespace so blank strings fail min_length validation."""
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("address", "phone", mode="before")
    @classmethod
    def normalize_optional_text(cls, value: object) -> object:
        """Trim optional fields and convert blank strings to None."""
        if isinstance(value, str):
            trimmed = value.strip()
            return trimmed or None
        return value


class ListingCreate(ListingBase):
    """Schema for creating a single business listing."""


class ListingBulkRequest(BaseModel):
    """Schema for bulk insertion of business listings."""

    listings: list[ListingCreate] = Field(..., min_length=1)


class ListingResponse(ListingBase):
    """Schema returned for a stored business listing."""

    id: int
    created_at: datetime


class BulkInsertStats(BaseModel):
    """Summary statistics returned after bulk insertion."""

    received: int
    inserted: int
    duplicates_skipped: int


class DashboardSummary(BaseModel):
    """Aggregated top-level metrics for the dashboard overview."""

    total_businesses: int
    total_cities: int
    total_categories: int
    total_sources: int


class BreakdownItem(BaseModel):
    """Aggregated count item for city, category, or source analytics."""

    name: str
    count: int


class PaginatedListingsResponse(BaseModel):
    """Paginated response wrapper for business listings."""

    items: list[ListingResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
