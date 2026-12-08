"""Scraper and cleaner integration tests that do not access the network or write MySQL."""

import unittest
from unittest.mock import patch

from scraper.data_cleaner import clean_and_validate_record
from scraper.scraper import (
    CollectionStats,
    ScraperConfig,
    RobotsChecker,
    run_scraper_pipeline,
    scrape_sulekha,
)


class FakeResponse:
    status_code = 200
    text = """
    <div class="rounded-lg shadow-sm">
      <h3>Fixture Cafe</h3>
      <a href="/fixture-contact-address">Bengaluru</a>
      <a href="tel:+91-9876543210">Call</a>
    </div>
    """


class FakeSession:
    def get(self, _url: str, timeout: int) -> FakeResponse:
        if timeout <= 0:
            raise AssertionError("Expected a positive request timeout")
        return FakeResponse()


class AllowAllRobots:
    def is_allowed(self, _url: str) -> bool:
        return True


class ScraperPipelineTests(unittest.TestCase):
    def test_sulekha_html_is_cleaned_into_a_valid_listing(self) -> None:
        stats = CollectionStats()
        with patch("scraper.scraper.time.sleep"):
            records = scrape_sulekha(
                FakeSession(),  # type: ignore[arg-type]
                AllowAllRobots(),  # type: ignore[arg-type]
                ScraperConfig(target_listings=1, request_delay_seconds=0),
                stats,
                max_records=1,
            )

        self.assertEqual(len(records), 1)
        cleaned = clean_and_validate_record(records[0])
        self.assertIsNotNone(cleaned)
        assert cleaned is not None
        self.assertEqual(cleaned["business_name"], "Fixture Cafe")
        self.assertEqual(cleaned["city"], "Bangalore")
        self.assertEqual(cleaned["category"], "Restaurants")
        self.assertEqual(cleaned["source"], "Sulekha")
        self.assertEqual(stats.urls_fetched, 1)

    def test_pipeline_deduplicates_before_calling_persistence(self) -> None:
        sulekha_records = [
            {
                "business_name": "Fixture Cafe",
                "category": "restaurant",
                "city": "Bengaluru",
                "address": "Main Road, Bengaluru",
                "phone": None,
                "source": "Sulekha",
            },
            {
                "business_name": "Fixture Cafe",
                "category": "Restaurants",
                "city": "Bangalore",
                "address": "Main Road, Bangalore",
                "phone": None,
                "source": "Sulekha",
            },
        ]
        hotfrog_records = [
            {
                "business_name": "Fixture Hotel",
                "category": "Hotels",
                "city": "Bangalore",
                "address": "Central Road, Bangalore",
                "phone": None,
                "source": "Hotfrog India",
            }
        ]
        with (
            patch("scraper.scraper.scrape_sulekha", return_value=sulekha_records),
            patch("scraper.scraper.scrape_hotfrog_india", return_value=hotfrog_records),
            patch("scraper.scraper.save_listings_to_db", return_value=(2, 0)) as persist,
        ):
            stats = run_scraper_pipeline(
                ScraperConfig(target_listings=2, request_delay_seconds=0, dry_run=False)
            )

        self.assertEqual(stats.raw_collected, 3)
        self.assertEqual(stats.in_memory_duplicates_skipped, 1)
        self.assertEqual(stats.valid_records, 2)
        self.assertEqual(stats.db_inserted, 2)
        self.assertEqual(stats.sample_records_added, 0)
        persist.assert_called_once()
        persisted_records = persist.call_args.args[0]
        self.assertEqual(len(persisted_records), 2)
        self.assertTrue(all(record["source"] != "Sample Dataset (Mock Fallback)" for record in persisted_records))


if __name__ == "__main__":
    unittest.main()
