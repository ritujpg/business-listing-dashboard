"""MySQL database connection utilities and parameterized queries (no ORM)."""

import ipaddress
import os
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator, Sequence

import mysql.connector
from dotenv import load_dotenv
from mysql.connector import Error as MySQLError
from mysql.connector.abstracts import MySQLConnectionAbstract
from mysql.connector.cursor import MySQLCursorAbstract

from models import TABLE_NAME

_BACKEND_DIR = Path(__file__).resolve().parent
_ROOT_DIR = _BACKEND_DIR.parent

# Load backend/.env first, then root .env without overwriting already-set env vars
load_dotenv(_BACKEND_DIR / ".env")
load_dotenv(_ROOT_DIR / ".env")

_GROUPABLE_COLUMNS: frozenset[str] = frozenset({"city", "category", "source"})


class DatabaseConnectionError(RuntimeError):
    """Raised when connecting to or querying MySQL fails."""


def _is_loopback_host(host: str) -> bool:
    """Return whether a MySQL host is explicitly local to this machine."""
    if host.rstrip(".").casefold() == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def get_db_config(include_database: bool = True) -> dict[str, Any]:
    """Build MySQL connection configuration from environment variables."""
    raw_port = os.getenv("DB_PORT", "3306").strip() or "3306"
    try:
        port = int(raw_port)
    except ValueError as exc:
        raise DatabaseConnectionError(f"Invalid DB_PORT value: {raw_port!r}") from exc

    host = os.getenv("DB_HOST", "localhost").strip() or "localhost"
    user = os.getenv("DB_USER", "").strip()
    password = os.getenv("DB_PASSWORD", "")
    is_loopback = _is_loopback_host(host)

    if not user:
        raise DatabaseConnectionError("DB_USER must be explicitly configured.")
    if not password:
        raise DatabaseConnectionError("DB_PASSWORD must be explicitly configured.")
    if not is_loopback and user.casefold() == "root":
        raise DatabaseConnectionError("Remote MySQL connections must use a dedicated database account.")

    config: dict[str, Any] = {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "connection_timeout": 10,
    }
    if include_database:
        config["database"] = os.getenv("DB_NAME", "honeybee_db")
    if not is_loopback:
        ssl_ca = os.getenv("DB_SSL_CA", "").strip()
        if not ssl_ca:
            raise DatabaseConnectionError("DB_SSL_CA must be configured for remote MySQL connections.")
        config.update(
            ssl_ca=ssl_ca,
            ssl_verify_cert=True,
            ssl_verify_identity=True,
        )
    return config


def get_connection(include_database: bool = True) -> MySQLConnectionAbstract:
    """Create and return a direct MySQL connection without persistent pooling."""
    config = get_db_config(include_database=include_database)
    try:
        return mysql.connector.connect(**config)
    except MySQLError as exc:
        target_db = config.get("database", "<none>")
        raise DatabaseConnectionError(
            f"Unable to connect to MySQL at {config['host']}:{config['port']} "
            f"(database={target_db}): {exc.msg}"
        ) from exc


@contextmanager
def get_db_cursor(
    dictionary: bool = True,
    commit: bool = False,
) -> Iterator[tuple[MySQLConnectionAbstract, MySQLCursorAbstract]]:
    """Yield a MySQL connection and cursor, guaranteeing rollback and safe closure."""
    conn: MySQLConnectionAbstract | None = None
    cursor: MySQLCursorAbstract | None = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=dictionary)
        yield conn, cursor
        if commit:
            conn.commit()
    except MySQLError as exc:
        if conn is not None and conn.is_connected():
            conn.rollback()
        raise DatabaseConnectionError(f"MySQL operation failed: {exc.msg}") from exc
    except Exception:
        if conn is not None and conn.is_connected():
            conn.rollback()
        raise
    finally:
        try:
            if cursor is not None:
                cursor.close()
        finally:
            if conn is not None and conn.is_connected():
                conn.close()


def fetch_one(query: str, params: Sequence[Any] | None = None) -> dict[str, Any] | None:
    """Execute a parameterized SELECT query and return a single row as a dict."""
    with get_db_cursor(dictionary=True, commit=False) as (_, cursor):
        cursor.execute(query, tuple(params or ()))
        return cursor.fetchone()


def fetch_all(query: str, params: Sequence[Any] | None = None) -> list[dict[str, Any]]:
    """Execute a parameterized SELECT query and return all matching rows."""
    with get_db_cursor(dictionary=True, commit=False) as (_, cursor):
        cursor.execute(query, tuple(params or ()))
        return list(cursor.fetchall())


def check_database_health() -> dict[str, Any]:
    """Verify MySQL connectivity and active database using a lightweight parameterized query."""
    row = fetch_one("SELECT DATABASE() AS active_database, VERSION() AS mysql_version")
    return {
        "connected": True,
        "active_database": row["active_database"] if row else None,
        "mysql_version": row["mysql_version"] if row else None,
    }


def bulk_insert_listings(
    records: Sequence[tuple[str, str, str, str | None, str | None, str]],
    batch_size: int = 100,
) -> tuple[int, int]:
    """Bulk insert validated listings with parameterized INSERT IGNORE (dedup-safe)."""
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
            cursor.executemany(insert_sql, batch)
            if cursor.rowcount and cursor.rowcount > 0:
                inserted_total += cursor.rowcount

    duplicates_skipped = max(len(records) - inserted_total, 0)
    return inserted_total, duplicates_skipped


def get_dashboard_summary() -> dict[str, int]:
    """Fetch total listings and distinct city, category, and source counts in one query."""
    query = f"""
        SELECT
            COUNT(*) AS total_businesses,
            COUNT(DISTINCT city) AS total_cities,
            COUNT(DISTINCT category) AS total_categories,
            COUNT(DISTINCT source) AS total_sources
        FROM `{TABLE_NAME}`
    """
    row = fetch_one(query)
    if not row:
        return {
            "total_businesses": 0,
            "total_cities": 0,
            "total_categories": 0,
            "total_sources": 0,
        }
    return {
        "total_businesses": int(row["total_businesses"]),
        "total_cities": int(row["total_cities"]),
        "total_categories": int(row["total_categories"]),
        "total_sources": int(row["total_sources"]),
    }


def get_grouped_counts(column: str) -> list[dict[str, Any]]:
    """Return listing counts grouped by a whitelisted column (city, category, or source)."""
    if column not in _GROUPABLE_COLUMNS:
        raise ValueError(f"Unsupported grouping column: {column}")

    query = f"""
        SELECT `{column}` AS name, COUNT(*) AS count
        FROM `{TABLE_NAME}`
        GROUP BY `{column}`
        ORDER BY count DESC, `{column}` ASC
    """
    rows = fetch_all(query)
    return [{"name": str(row["name"]), "count": int(row["count"])} for row in rows]


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcard characters so literal % and _ match accurately."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def get_paginated_listings(
    page: int,
    page_size: int,
    search: str | None = None,
    city: str | None = None,
    category: str | None = None,
    source: str | None = None,
) -> tuple[list[dict[str, Any]], int]:
    """Fetch paginated, searchable, and filterable listings using parameterized SQL."""
    clauses: list[str] = []
    params: list[Any] = []

    search_clean = search.strip() if search else ""
    city_clean = city.strip() if city else ""
    category_clean = category.strip() if category else ""
    source_clean = source.strip() if source else ""

    if search_clean:
        like_term = f"%{_escape_like(search_clean)}%"
        clauses.append("(business_name LIKE %s OR address LIKE %s OR category LIKE %s)")
        params.extend([like_term, like_term, like_term])
    if city_clean:
        clauses.append("city = %s")
        params.append(city_clean)
    if category_clean:
        clauses.append("category = %s")
        params.append(category_clean)
    if source_clean:
        clauses.append("source = %s")
        params.append(source_clean)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    offset = (page - 1) * page_size

    count_query = f"SELECT COUNT(*) AS total FROM `{TABLE_NAME}` {where_sql}"
    data_query = f"""
        SELECT id, business_name, category, city, address, phone, source, created_at
        FROM `{TABLE_NAME}`
        {where_sql}
        ORDER BY id DESC
        LIMIT %s OFFSET %s
    """

    with get_db_cursor(dictionary=True, commit=False) as (_, cursor):
        cursor.execute(count_query, tuple(params))
        count_row = cursor.fetchone()
        total = int(count_row["total"]) if count_row else 0

        cursor.execute(data_query, tuple([*params, page_size, offset]))
        rows = list(cursor.fetchall())

    return rows, total
