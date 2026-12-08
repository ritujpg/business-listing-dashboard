"""Authentication tests for the bulk listing endpoint without live database writes."""

import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app

_TEST_API_KEY = "test-only-bulk-key"
_PAYLOAD = {
    "listings": [
        {
            "business_name": "Fixture Business",
            "category": "Restaurants",
            "city": "Bangalore",
            "source": "Test Source",
        }
    ]
}


class BulkInsertAuthorizationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)

    def test_bulk_insert_is_disabled_without_configured_key(self) -> None:
        with patch.dict(os.environ, {"BULK_INSERT_API_KEY": ""}):
            with patch("routes.listings.bulk_insert_listings") as insert:
                response = self.client.post("/api/listings/bulk", json=_PAYLOAD)

        self.assertEqual(response.status_code, 503)
        insert.assert_not_called()

    def test_bulk_insert_rejects_missing_and_invalid_keys(self) -> None:
        with patch.dict(os.environ, {"BULK_INSERT_API_KEY": _TEST_API_KEY}):
            missing = self.client.post("/api/listings/bulk", json=_PAYLOAD)
            invalid = self.client.post(
                "/api/listings/bulk",
                json=_PAYLOAD,
                headers={"Authorization": "Bearer invalid-key"},
            )

        self.assertEqual(missing.status_code, 401)
        self.assertEqual(invalid.status_code, 401)
        self.assertEqual(missing.headers["www-authenticate"], "Bearer")

    def test_authorized_bulk_insert_uses_duplicate_safe_response(self) -> None:
        with patch.dict(os.environ, {"BULK_INSERT_API_KEY": _TEST_API_KEY}):
            with patch("routes.listings.bulk_insert_listings", return_value=(0, 1)) as insert:
                response = self.client.post(
                    "/api/listings/bulk",
                    json=_PAYLOAD,
                    headers={"Authorization": f"Bearer {_TEST_API_KEY}"},
                )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json(), {"received": 1, "inserted": 0, "duplicates_skipped": 1})
        insert.assert_called_once()


if __name__ == "__main__":
    unittest.main()
