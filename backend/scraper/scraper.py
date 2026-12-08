"""Permitted web scraper and MySQL loader for Phase 3 (no SQLAlchemy / no ORM).

Sources (checked dynamically against robots.txt via urllib.robotparser):
1. Sulekha (https://www.sulekha.com/{category}/{city}) via Requests + BeautifulSoup.
2. Hotfrog India (https://www.hotfrog.in/search/{city}/{category}) via Requests + BeautifulSoup.

Optional fallback:
- If live public sources are unreachable or blocked and `--allow-sample-fallback` is
  explicitly enabled, clearly labelled sample records (`source="Sample Dataset (Mock Fallback)"`)
  can be generated so sample data is never misrepresented as genuinely scraped data.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup

_BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from database import DatabaseConnectionError, fetch_all, fetch_one, get_db_cursor  # noqa: E402
from models import TABLE_NAME  # noqa: E402
from scraper.data_cleaner import (  # noqa: E402
    clean_and_validate_record,
    deduplicate_records,
)

LOGGER = logging.getLogger("business_scraper")

USER_AGENT = "BusinessListingDashboardBot/1.0 (+educational-project)"

CITIES: tuple[str, ...] = (
    "bangalore",
    "mumbai",
    "delhi",
    "hyderabad",
    "chennai",
    "pune",
)

SULEKHA_CATEGORIES: tuple[str, ...] = (
    "restaurants",
    "hotels",
    "dentists",
    "gyms",
    "schools",
    "packers-and-movers",
    "real-estate-agents",
    "travel-agents",
    "computer-repair-services",
    "car-rentals",
)

HOTFROG_CATEGORIES: tuple[tuple[str, str], ...] = (
    ("restaurants", "Restaurants"),
    ("hotels", "Hotels"),
    ("dentists", "Dentists"),
    ("gyms", "Gyms & Fitness"),
    ("schools", "Schools"),
    ("real-estate", "Real Estate Agents"),
    ("travel-agents", "Travel Agents"),
    ("car-rental", "Car Rentals"),
)


@dataclass
class ScraperConfig:
    """Runtime configuration for scraping delays, timeouts, and target counts."""

    target_listings: int = int(os.getenv("SCRAPER_TARGET_LISTINGS", "600"))
    request_delay_seconds: float = float(os.getenv("SCRAPER_REQUEST_DELAY", "0.75"))
    timeout_seconds: int = int(os.getenv("SCRAPER_TIMEOUT_SECONDS", "15"))
    batch_size: int = 100
    dry_run: bool = False
    allow_sample_fallback: bool = False


@dataclass
class CollectionStats:
    """Execution summary metrics for Phase 3 collection and database insertion."""

    raw_collected: int = 0
    valid_records: int = 0
    invalid_dropped: int = 0
    in_memory_duplicates_skipped: int = 0
    db_inserted: int = 0
    db_duplicates_skipped: int = 0
    sample_records_added: int = 0
    urls_fetched: int = 0
    urls_skipped_robots: int = 0
    urls_failed: int = 0
    per_source_collected: dict[str, int] = field(default_factory=dict)


class RobotsChecker:
    """Caches and evaluates robots.txt rules per origin before issuing requests."""

    def __init__(self, session: requests.Session, timeout_seconds: int = 10) -> None:
        self._session = session
        self._timeout = timeout_seconds
        self._parsers: dict[str, RobotFileParser | None] = {}

    def is_allowed(self, url: str, user_agent: str = USER_AGENT) -> bool:
        """Return True if robots.txt allows fetching `url` for `user_agent`."""
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"

        if origin not in self._parsers:
            robots_url = f"{origin}/robots.txt"
            parser = RobotFileParser()
            parser.set_url(robots_url)
            try:
                resp = self._session.get(robots_url, timeout=self._timeout)
                if resp.status_code == 200:
                    parser.parse(resp.text.splitlines())
                    self._parsers[origin] = parser
                elif resp.status_code in (401, 403):
                    self._parsers[origin] = None
                else:
                    parser.parse([])
                    self._parsers[origin] = parser
            except requests.RequestException as exc:
                LOGGER.warning("Could not fetch %s (%s); skipping domain safely.", robots_url, exc)
                self._parsers[origin] = None

        cached = self._parsers[origin]
        if cached is None:
            return False
        return cached.can_fetch(user_agent, url)


def _extract_sulekha_address(card: BeautifulSoup, business_name: str, category_label: str) -> str | None:
    """Extract the short location/address line immediately following the card title."""
    lines = [line.strip() for line in card.stripped_strings if line.strip()]
    try:
        idx = lines.index(business_name)
    except ValueError:
        idx = -1

    skip_prefixes = ("open now", "closed", "- closes", "enquire now", "responds", "verified", "this business")
    for candidate in lines[idx + 1 : idx + 6]:
        lowered = candidate.lower()
        if any(lowered.startswith(prefix) for prefix in skip_prefixes):
            continue
        if lowered == category_label.lower():
            continue
        if len(candidate) > 180:
            continue
        return candidate
    return None


def _extract_tel_phone(container: BeautifulSoup) -> str | None:
    """Extract a publicly visible telephone link from a listing card, if present."""
    tel_link = container.select_one("a[href^='tel:']")
    if tel_link is not None:
        return tel_link.get("href", "").replace("tel:", "").strip() or tel_link.get_text(" ", strip=True)
    return None


def scrape_sulekha(
    session: requests.Session,
    robots: RobotsChecker,
    config: ScraperConfig,
    stats: CollectionStats,
    max_records: int,
) -> list[dict[str, Any]]:
    """Collect real business listings from permitted Sulekha category/city HTML pages."""
    collected: list[dict[str, Any]] = []

    for category_slug in SULEKHA_CATEGORIES:
        for city_slug in CITIES:
            if len(collected) >= max_records:
                return collected

            url = f"https://www.sulekha.com/{category_slug}/{city_slug}"
            if not robots.is_allowed(url):
                stats.urls_skipped_robots += 1
                LOGGER.info("Skipped by robots.txt: %s", url)
                continue

            try:
                resp = session.get(url, timeout=config.timeout_seconds)
                stats.urls_fetched += 1
            except requests.RequestException as exc:
                stats.urls_failed += 1
                LOGGER.warning("Request error for %s: %s", url, exc)
                time.sleep(config.request_delay_seconds)
                continue

            if resp.status_code == 404:
                time.sleep(config.request_delay_seconds)
                continue
            if resp.status_code in (403, 429) or resp.status_code >= 500:
                stats.urls_failed += 1
                LOGGER.warning("Blocked or unavailable (%s) at %s; respecting access controls.", resp.status_code, url)
                if resp.status_code in (403, 429):
                    return collected
                time.sleep(config.request_delay_seconds)
                continue

            soup = BeautifulSoup(resp.text, "html.parser")
            page_count = 0
            for h3 in soup.select("h3"):
                card = h3.find_parent("div", class_=lambda c: c and "rounded-lg" in c and "shadow-sm" in c)
                if card is None:
                    continue

                profile_link = card.select_one("a[sulga^='Business Listing Section'], a[href*='-contact-address']")
                if profile_link is None:
                    continue

                business_name = h3.get_text(" ", strip=True)
                category_label = category_slug.replace("-", " ").title()
                address = _extract_sulekha_address(card, business_name, category_label)
                phone = _extract_tel_phone(card)

                collected.append(
                    {
                        "business_name": business_name,
                        "category": category_slug,
                        "city": city_slug,
                        "address": address,
                        "phone": phone,
                        "source": "Sulekha",
                    }
                )
                page_count += 1

            LOGGER.info("Sulekha %s/%s -> extracted %d cards", category_slug, city_slug, page_count)
            time.sleep(config.request_delay_seconds)

    return collected


def scrape_hotfrog_india(
    session: requests.Session,
    robots: RobotsChecker,
    config: ScraperConfig,
    stats: CollectionStats,
    max_records: int,
) -> list[dict[str, Any]]:
    """Collect real business listings from permitted Hotfrog India HTML search pages."""
    collected: list[dict[str, Any]] = []

    for category_slug, category_label in HOTFROG_CATEGORIES:
        for city_slug in CITIES:
            if len(collected) >= max_records:
                return collected

            url = f"https://www.hotfrog.in/search/{city_slug}/{category_slug}"
            if not robots.is_allowed(url):
                stats.urls_skipped_robots += 1
                LOGGER.info("Skipped by robots.txt: %s", url)
                continue

            try:
                resp = session.get(url, timeout=config.timeout_seconds)
                stats.urls_fetched += 1
            except requests.RequestException as exc:
                stats.urls_failed += 1
                LOGGER.warning("Request error for %s: %s", url, exc)
                time.sleep(config.request_delay_seconds)
                continue

            if resp.status_code == 404:
                time.sleep(config.request_delay_seconds)
                continue
            if resp.status_code in (403, 429) or resp.status_code >= 500:
                stats.urls_failed += 1
                LOGGER.warning("Blocked or unavailable (%s) at %s; respecting access controls.", resp.status_code, url)
                if resp.status_code in (403, 429):
                    return collected
                time.sleep(config.request_delay_seconds)
                continue

            soup = BeautifulSoup(resp.text, "html.parser")
            page_count = 0
            for header in soup.select("div.entity-header"):
                h3 = header.select_one("h3")
                if h3 is None:
                    continue
                business_name = h3.get_text(" ", strip=True)
                if not business_name or business_name.lower() == "business profile":
                    continue

                card_container = header.parent
                details = card_container.select_one("div.entity-details") if card_container else None
                address: str | None = None
                phone: str | None = None

                if details is not None:
                    detail_lines = [line.strip() for line in details.stripped_strings if line.strip()]
                    for line in detail_lines:
                        if line.lower() == "business profile":
                            continue
                        if len(line) <= 200:
                            address = line
                            break
                    phone = _extract_tel_phone(details)

                collected.append(
                    {
                        "business_name": business_name,
                        "category": category_label,
                        "city": city_slug,
                        "address": address,
                        "phone": phone,
                        "source": "Hotfrog India",
                    }
                )
                page_count += 1

            LOGGER.info("Hotfrog India %s/%s -> extracted %d cards", city_slug, category_slug, page_count)
            time.sleep(config.request_delay_seconds)

    return collected


def generate_labelled_sample_fallback(count_needed: int) -> list[dict[str, Any]]:
    """Generate explicitly labelled mock fallback records ONLY if permitted live scraping falls short."""
    cities = ("Bangalore", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune")
    categories = ("Restaurants", "Hotels", "Dentists", "Gyms & Fitness", "Schools")
    records: list[dict[str, Any]] = []
    for idx in range(1, count_needed + 1):
        city = cities[(idx - 1) % len(cities)]
        category = categories[(idx - 1) % len(categories)]
        records.append(
            {
                "business_name": f"Sample {category.rstrip('s')} Enterprise {idx:03d}",
                "category": category,
                "city": city,
                "address": f"Plot {10 + (idx % 90)}, Main Commercial Road, {city}",
                "phone": None,
                "source": "Sample Dataset (Mock Fallback)",
            }
        )
    return records


def save_listings_to_db(records: list[dict[str, Any]], batch_size: int = 100) -> tuple[int, int]:
    """Insert cleaned records into listing_master using parameterized INSERT IGNORE queries."""
    if not records:
        return 0, 0

    insert_sql = f"""
        INSERT IGNORE INTO `{TABLE_NAME}` (
            business_name, category, city, address, phone, source
        ) VALUES (%s, %s, %s, %s, %s, %s)
    """
    inserted_total = 0

    with get_db_cursor(dictionary=False, commit=True) as (_, cursor):
        for start in range(0, len(records), batch_size):
            batch = records[start : start + batch_size]
            params = [
                (
                    item["business_name"],
                    item["category"],
                    item["city"],
                    item["address"],
                    item["phone"],
                    item["source"],
                )
                for item in batch
            ]
            cursor.executemany(insert_sql, params)
            if cursor.rowcount and cursor.rowcount > 0:
                inserted_total += cursor.rowcount

    duplicates_skipped = max(len(records) - inserted_total, 0)
    return inserted_total, duplicates_skipped


def fetch_database_breakdown() -> dict[str, Any]:
    """Read live table totals and source-wise counts from listing_master."""
    total_row = fetch_one(f"SELECT COUNT(*) AS total_rows FROM `{TABLE_NAME}`")
    source_rows = fetch_all(
        f"SELECT source, COUNT(*) AS count FROM `{TABLE_NAME}` GROUP BY source ORDER BY count DESC"
    )
    city_rows = fetch_all(
        f"SELECT city, COUNT(*) AS count FROM `{TABLE_NAME}` GROUP BY city ORDER BY count DESC LIMIT 10"
    )
    category_rows = fetch_all(
        f"SELECT category, COUNT(*) AS count FROM `{TABLE_NAME}` GROUP BY category ORDER BY count DESC LIMIT 10"
    )
    return {
        "total_rows": total_row["total_rows"] if total_row else 0,
        "by_source": source_rows,
        "top_cities": city_rows,
        "top_categories": category_rows,
    }


def run_scraper_pipeline(config: ScraperConfig) -> CollectionStats:
    """Run scraping, cleaning, validation, deduplication, and MySQL insertion."""
    stats = CollectionStats()
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.9"})
    robots = RobotsChecker(session=session, timeout_seconds=config.timeout_seconds)

    raw_records: list[dict[str, Any]] = []
    try:
        sulekha_target = max(int(config.target_listings * 0.72), 400)
        sulekha_records = scrape_sulekha(session, robots, config, stats, max_records=sulekha_target)
        raw_records.extend(sulekha_records)

        hotfrog_target = max(config.target_listings - len(sulekha_records) + 120, 220)
        hotfrog_records = scrape_hotfrog_india(session, robots, config, stats, max_records=hotfrog_target)
        raw_records.extend(hotfrog_records)
    finally:
        session.close()

    stats.raw_collected = len(raw_records)

    valid_records: list[dict[str, Any]] = []
    for raw in raw_records:
        cleaned = clean_and_validate_record(raw)
        if cleaned is None:
            stats.invalid_dropped += 1
            continue
        valid_records.append(cleaned)

    unique_records, in_mem_dups = deduplicate_records(valid_records)
    stats.in_memory_duplicates_skipped = in_mem_dups

    if config.allow_sample_fallback and len(unique_records) < config.target_listings:
        needed = config.target_listings - len(unique_records)
        LOGGER.warning(
            "Live sources yielded %d unique records (< %d). Adding %d explicitly labelled sample fallback records.",
            len(unique_records),
            config.target_listings,
            needed,
        )
        fallback_raw = generate_labelled_sample_fallback(needed)
        for item in fallback_raw:
            cleaned = clean_and_validate_record(item)
            if cleaned is not None:
                unique_records.append(cleaned)
                stats.sample_records_added += 1

    stats.valid_records = len(unique_records)
    for item in unique_records:
        src = item["source"]
        stats.per_source_collected[src] = stats.per_source_collected.get(src, 0) + 1

    if not config.dry_run:
        inserted, db_dups = save_listings_to_db(unique_records, batch_size=config.batch_size)
        stats.db_inserted = inserted
        stats.db_duplicates_skipped = db_dups

    return stats


def print_summary(stats: CollectionStats, db_summary: dict[str, Any] | None) -> None:
    """Print a clear Phase 3 execution and database summary without sensitive data."""
    print("\n" + "=" * 56)
    print("PHASE 3 - SCRAPING & COLLECTION SUMMARY")
    print("=" * 56)
    print(f"URLs Fetched                : {stats.urls_fetched}")
    print(f"URLs Skipped (robots.txt)   : {stats.urls_skipped_robots}")
    print(f"URLs Failed / Unavailable   : {stats.urls_failed}")
    print(f"Raw Records Collected       : {stats.raw_collected}")
    print(f"Invalid Records Dropped     : {stats.invalid_dropped}")
    print(f"In-Memory Duplicates Skipped: {stats.in_memory_duplicates_skipped}")
    print(f"Valid Unique Records        : {stats.valid_records}")
    print(f"Sample Fallback Records     : {stats.sample_records_added}")
    print(f"MySQL Records Inserted      : {stats.db_inserted}")
    print(f"MySQL Duplicates Skipped    : {stats.db_duplicates_skipped}")

    print("\nCollected Unique Records by Source:")
    for source_name, count in sorted(stats.per_source_collected.items(), key=lambda x: -x[1]):
        print(f"  - {source_name}: {count}")

    if db_summary is not None:
        print(f"\nTotal Rows in `{TABLE_NAME}`: {db_summary['total_rows']}")
        print("Database Source-Wise Counts:")
        for row in db_summary["by_source"]:
            print(f"  - {row['source']}: {row['count']}")
        print("Top Cities in Database:")
        for row in db_summary["top_cities"]:
            print(f"  - {row['city']}: {row['count']}")
        print("Top Categories in Database:")
        for row in db_summary["top_categories"]:
            print(f"  - {row['category']}: {row['count']}")
    print("=" * 56 + "\n")


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments for configuring scraper behavior."""
    parser = argparse.ArgumentParser(description="Run Phase 3 business listing scraper.")
    parser.add_argument("--target", type=int, default=600, help="Target minimum unique listings (default: 600).")
    parser.add_argument("--delay", type=float, default=0.75, help="Delay in seconds between requests.")
    parser.add_argument("--dry-run", action="store_true", help="Scrape and clean without inserting into MySQL.")
    parser.add_argument(
        "--allow-sample-fallback",
        action="store_true",
        help="Explicitly allow clearly labelled sample fallback records if live sources fall short.",
    )
    return parser.parse_args()


def main() -> int:
    """CLI entry point for Phase 3 scraping and database persistence."""
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    args = parse_args()
    config = ScraperConfig(
        target_listings=max(args.target, 1),
        request_delay_seconds=max(args.delay, 0.25),
        dry_run=args.dry_run,
        allow_sample_fallback=args.allow_sample_fallback,
    )

    try:
        stats = run_scraper_pipeline(config)
        db_summary = None if config.dry_run else fetch_database_breakdown()
        print_summary(stats, db_summary)
        return 0
    except DatabaseConnectionError as exc:
        LOGGER.error("Database error during Phase 3 persistence: %s", exc)
        return 1
    except Exception as exc:
        LOGGER.error("Unexpected scraper error: %s", exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
