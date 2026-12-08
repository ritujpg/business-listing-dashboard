"""Secure local terminal helper to set DB_PASSWORD in backend/.env using getpass."""

import getpass
import shutil
from pathlib import Path

from dotenv import dotenv_values, set_key

BACKEND_DIR = Path(__file__).resolve().parent
ENV_PATH = BACKEND_DIR / ".env"
ENV_EXAMPLE_PATH = BACKEND_DIR / ".env.example"


def main() -> int:
    """Prompt locally for MySQL password without echoing and save it to backend/.env."""
    if not ENV_PATH.exists():
        if not ENV_EXAMPLE_PATH.exists():
            print("ERROR: Neither backend/.env nor backend/.env.example was found.")
            return 1
        shutil.copyfile(ENV_EXAMPLE_PATH, ENV_PATH)

    current_values = dotenv_values(ENV_PATH)
    if current_values.get("DB_PASSWORD"):
        print("DB_PASSWORD is already configured in backend/.env. No changes made.")
        return 0

    password = getpass.getpass("Enter MySQL root password (input hidden): ")
    if not password:
        print("No password entered. backend/.env was not modified.")
        return 1

    set_key(ENV_PATH, "DB_PASSWORD", password, quote_mode="always")
    print("SUCCESS: DB_PASSWORD saved to backend/.env (other settings preserved).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
