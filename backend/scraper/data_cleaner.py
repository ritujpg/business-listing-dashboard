"""Data cleaning, normalization, validation, and deduplication utilities for Phase 3."""

from __future__ import annotations

import html
import re
from typing import Any, Iterable

_WHITESPACE_RE = re.compile(r"\s+")
_PHONE_ALLOWED_RE = re.compile(r"[^0-9+\-()\s]")
_DIGITS_RE = re.compile(r"\d")

CITY_ALIASES: dict[str, str] = {
    "bengaluru": "Bangalore",
    "bangalore": "Bangalore",
    "mumbai": "Mumbai",
    "bombay": "Mumbai",
    "delhi": "Delhi",
    "new delhi": "Delhi",
    "hyderabad": "Hyderabad",
    "chennai": "Chennai",
    "madras": "Chennai",
    "pune": "Pune",
    "kolkata": "Kolkata",
    "calcutta": "Kolkata",
    "ahmedabad": "Ahmedabad",
}

CATEGORY_ALIASES: dict[str, str] = {
    "restaurants": "Restaurants",
    "restaurant": "Restaurants",
    "food & dining": "Restaurants",
    "hotels": "Hotels",
    "hotel": "Hotels",
    "guest_house": "Hotels",
    "dentists": "Dentists",
    "dentist": "Dentists",
    "gyms": "Gyms & Fitness",
    "gym": "Gyms & Fitness",
    "fitness_centre": "Gyms & Fitness",
    "schools": "Schools",
    "school": "Schools",
    "packers-and-movers": "Packers & Movers",
    "packers and movers": "Packers & Movers",
    "real-estate-agents": "Real Estate Agents",
    "real estate agents": "Real Estate Agents",
    "travel-agents": "Travel Agents",
    "travel agents": "Travel Agents",
    "computer-repair-services": "Computer Repair",
    "computer repair services": "Computer Repair",
    "car-rentals": "Car Rentals",
    "car rentals": "Car Rentals",
    "cafe": "Cafes",
    "cafes": "Cafes",
    "hospital": "Hospitals",
    "hospitals": "Hospitals",
    "pharmacy": "Pharmacies",
    "pharmacies": "Pharmacies",
    "bank": "Banks",
    "banks": "Banks",
    "supermarket": "Supermarkets",
    "supermarkets": "Supermarkets",
    "clinic": "Clinics",
    "clinics": "Clinics",
}

IGNORED_BUSINESS_NAMES: frozenset[str] = frozenset(
    {
        "verified",
        "enquire now",
        "get quotes",
        "sponsored",
        "open now",
        "view more",
        "read more",
        "home",
        "na",
        "n/a",
        "none",
        "null",
    }
)


def clean_text(value: Any) -> str | None:
    """Decode HTML entities, collapse whitespace, and return None if blank."""
    if value is None:
        return None
    text = html.unescape(str(value))
    text = text.replace("\ufffd", " ")
    text = _WHITESPACE_RE.sub(" ", text).strip()
    return text or None


def normalize_city(city: Any) -> str | None:
    """Normalize city names and enforce the VARCHAR(150) column limit."""
    cleaned = clean_text(city)
    if not cleaned:
        return None
    mapped = CITY_ALIASES.get(cleaned.lower(), cleaned.title())
    return mapped[:150]


def normalize_category(category: Any) -> str | None:
    """Normalize category labels and enforce the VARCHAR(150) column limit."""
    cleaned = clean_text(category)
    if not cleaned:
        return None
    key = cleaned.lower()
    mapped = CATEGORY_ALIASES.get(key)
    if mapped is None:
        mapped = cleaned.replace("-", " ").title()
    return mapped[:150]


def clean_phone(phone: Any) -> str | None:
    """Validate and clean phone numbers to fit VARCHAR(30), returning None if invalid."""
    cleaned = clean_text(phone)
    if not cleaned:
        return None

    # Take first number if multiple numbers are separated by comma/slash/semicolon
    first_part = re.split(r"[,;/|]", cleaned)[0].strip()
    sanitized = _PHONE_ALLOWED_RE.sub("", first_part).strip()
    digits = _DIGITS_RE.findall(sanitized)
    if len(digits) < 7 or len(set(digits)) == 1:
        return None
    return sanitized[:30]


def clean_address(address: Any) -> str | None:
    """Clean address text and remove empty/placeholder values."""
    cleaned = clean_text(address)
    if not cleaned:
        return None
    cleaned = cleaned.strip(" ,;-")
    if len(cleaned) < 3:
        return None
    return cleaned[:1000]


def is_valid_business_name(name: str | None) -> bool:
    """Check whether a cleaned business name is meaningful and non-generic."""
    if not name or len(name) < 2:
        return False
    lowered = name.lower()
    if lowered in IGNORED_BUSINESS_NAMES:
        return False
    if not any(ch.isalpha() for ch in name):
        return False
    return True


def clean_and_validate_record(raw: dict[str, Any]) -> dict[str, Any] | None:
    """Normalize and validate a raw listing dict for listing_master insertion."""
    business_name = clean_text(raw.get("business_name"))
    if not is_valid_business_name(business_name):
        return None
    assert business_name is not None
    business_name = business_name[:255]

    category = normalize_category(raw.get("category"))
    city = normalize_city(raw.get("city"))
    source = clean_text(raw.get("source"))
    if not category or not city or not source:
        return None

    address = clean_address(raw.get("address"))
    phone = clean_phone(raw.get("phone"))

    return {
        "business_name": business_name,
        "category": category,
        "city": city,
        "address": address,
        "phone": phone,
        "source": source[:100],
    }


def make_dedup_key(record: dict[str, Any]) -> tuple[str, str, str]:
    """Build a key matching MySQL UNIQUE KEY uq_listing_dedup (business_name(150), city(100), source(100))."""
    return (
        str(record["business_name"])[:150].strip().lower(),
        str(record["city"])[:100].strip().lower(),
        str(record["source"])[:100].strip().lower(),
    )


def deduplicate_records(records: Iterable[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
    """Remove duplicate records in-memory using the database deduplication key."""
    seen: set[tuple[str, str, str]] = set()
    unique: list[dict[str, Any]] = []
    duplicates_skipped = 0

    for record in records:
        key = make_dedup_key(record)
        if key in seen:
            duplicates_skipped += 1
            continue
        seen.add(key)
        unique.append(record)

    return unique, duplicates_skipped
