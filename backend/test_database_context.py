"""Focused tests for MySQL context cleanup without requiring a live write."""

import os
import unittest
from unittest.mock import MagicMock, patch

from database import DatabaseConnectionError, bulk_insert_listings, get_db_config, get_db_cursor


class DatabaseCursorContextTests(unittest.TestCase):
    def test_database_credentials_must_be_explicit(self) -> None:
        with patch.dict(os.environ, {"DB_USER": "", "DB_PASSWORD": ""}):
            with self.assertRaisesRegex(DatabaseConnectionError, "DB_USER"):
                get_db_config()

        with patch.dict(os.environ, {"DB_USER": "reader", "DB_PASSWORD": ""}):
            with self.assertRaisesRegex(DatabaseConnectionError, "DB_PASSWORD"):
                get_db_config()

    def test_loopback_database_connection_does_not_require_tls(self) -> None:
        with patch.dict(
            os.environ,
            {
                "DB_HOST": "127.0.0.1",
                "DB_USER": "reader",
                "DB_PASSWORD": "test-password",
                "DB_SSL_CA": "",
            },
        ):
            config = get_db_config()

        self.assertEqual(config["host"], "127.0.0.1")
        self.assertNotIn("ssl_ca", config)

    def test_remote_database_requires_validated_tls_and_non_root_user(self) -> None:
        with patch.dict(
            os.environ,
            {"DB_HOST": "mysql.example.test", "DB_USER": "reader", "DB_PASSWORD": "test-password", "DB_SSL_CA": ""},
        ):
            with self.assertRaisesRegex(DatabaseConnectionError, "DB_SSL_CA"):
                get_db_config()

        with patch.dict(
            os.environ,
            {"DB_HOST": "mysql.example.test", "DB_USER": "root", "DB_PASSWORD": "test-password"},
        ):
            with self.assertRaisesRegex(DatabaseConnectionError, "dedicated database account"):
                get_db_config()

        with patch.dict(
            os.environ,
            {
                "DB_HOST": "mysql.example.test",
                "DB_USER": "reader",
                "DB_PASSWORD": "test-password",
                "DB_SSL_CA": "C:\\certs\\mysql-ca.pem",
            },
        ):
            config = get_db_config()

        self.assertTrue(config["ssl_verify_cert"])
        self.assertTrue(config["ssl_verify_identity"])

    @patch("database.get_db_cursor")
    def test_bulk_insert_uses_parameterized_sql_and_counts_duplicates(
        self, get_db_cursor_mock: MagicMock
    ) -> None:
        connection = MagicMock()
        cursor = MagicMock()
        get_db_cursor_mock.return_value.__enter__.return_value = (connection, cursor)

        row_counts = iter((2, 0))

        def executemany(_query: str, _batch: list[tuple[str, str, str, str | None, str | None, str]]) -> None:
            cursor.rowcount = next(row_counts)

        cursor.executemany.side_effect = executemany
        records = [
            ("Fixture One", "Restaurants", "Bangalore", None, None, "Test"),
            ("Fixture Two", "Restaurants", "Bangalore", None, None, "Test"),
            ("Fixture Three", "Restaurants", "Bangalore", None, None, "Test"),
        ]

        self.assertEqual(bulk_insert_listings(records, batch_size=2), (2, 1))
        get_db_cursor_mock.assert_called_once_with(dictionary=False, commit=True)
        self.assertEqual(cursor.executemany.call_count, 2)
        sql = cursor.executemany.call_args_list[0].args[0]
        self.assertIn("INSERT IGNORE", sql)
        self.assertEqual(sql.count("%s"), 6)

    @patch("database.get_connection")
    def test_rolls_back_on_application_error_and_closes_resources(self, get_connection: MagicMock) -> None:
        connection = MagicMock()
        cursor = MagicMock()
        connection.cursor.return_value = cursor
        connection.is_connected.return_value = True
        get_connection.return_value = connection

        with self.assertRaisesRegex(RuntimeError, "operation failed"):
            with get_db_cursor(commit=True):
                raise RuntimeError("operation failed")

        connection.rollback.assert_called_once_with()
        connection.commit.assert_not_called()
        cursor.close.assert_called_once_with()
        connection.close.assert_called_once_with()

    @patch("database.get_connection")
    def test_closes_connection_when_cursor_close_fails(self, get_connection: MagicMock) -> None:
        connection = MagicMock()
        cursor = MagicMock()
        cursor.close.side_effect = RuntimeError("cursor close failed")
        connection.cursor.return_value = cursor
        connection.is_connected.return_value = True
        get_connection.return_value = connection

        with self.assertRaisesRegex(RuntimeError, "cursor close failed"):
            with get_db_cursor():
                pass

        connection.close.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
