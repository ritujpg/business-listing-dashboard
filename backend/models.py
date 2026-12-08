"""Domain data structures and SQL table constants for listing_master (non-ORM)."""

from dataclasses import dataclass
from datetime import datetime
from typing import Optional

TABLE_NAME = "listing_master"


@dataclass(frozen=True)
class ListingRecord:
    """Represents a row in the listing_master MySQL table."""

    business_name: str
    category: str
    city: str
    address: Optional[str]
    phone: Optional[str]
    source: str
    id: Optional[int] = None
    created_at: Optional[datetime] = None
