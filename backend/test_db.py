"""Standalone read-only MySQL connection verification script for Phase 2."""

import sys

from database import DatabaseConnectionError, get_connection
from models import TABLE_NAME


def run_connection_test() -> int:
    """Verify MySQL connectivity, active database, listing_master existence, and SELECT query."""
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT DATABASE() AS active_db, VERSION() AS mysql_version")
        meta = cursor.fetchone()
        active_db = meta["active_db"] if meta else None
        mysql_version = meta["mysql_version"] if meta else "unknown"

        cursor.execute("SHOW TABLES LIKE %s", (TABLE_NAME,))
        table_row = cursor.fetchone()
        if not table_row:
            print(
                f"FAILURE: Connected to MySQL {mysql_version} (database={active_db}), "
                f"but table '{TABLE_NAME}' does not exist. Run database/listing_master.sql first."
            )
            return 1

        cursor.execute(f"SELECT COUNT(*) AS row_count FROM `{TABLE_NAME}`")
        count_row = cursor.fetchone()
        row_count = count_row["row_count"] if count_row else 0

        print("SUCCESS: MySQL database connection verified.")
        print(f"  MySQL Version   : {mysql_version}")
        print(f"  Active Database : {active_db}")
        print(f"  Table Verified  : {TABLE_NAME}")
        print(f"  Current Rows    : {row_count}")
        return 0

    except DatabaseConnectionError as exc:
        print(f"FAILURE: {exc}")
        return 1
    except Exception as exc:
        print(f"FAILURE: Unexpected error during database test: {exc}")
        return 1
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    sys.exit(run_connection_test())
