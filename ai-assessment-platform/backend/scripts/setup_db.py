"""
Creates the PostgreSQL database if it doesn't exist, then runs Alembic migrations.
Usage: python scripts/setup_db.py
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from dotenv import load_dotenv
load_dotenv()

import psycopg2
from psycopg2 import sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from app.core.config import settings


def get_db_name_and_base_url() -> tuple[str, str]:
    """Extract DB name and base connection URL (without DB name)."""
    url = settings.DATABASE_URL
    # Strip asyncpg prefix if present
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    # Split off the database name
    base, db_name = url.rsplit("/", 1)
    return db_name, base


def create_database() -> None:
    db_name, base_url = get_db_name_and_base_url()

    # Connect to default 'postgres' database to create our DB
    conn_url = f"{base_url}/postgres"
    print(f"Connecting to: {conn_url.replace(conn_url.split(':')[2].split('@')[0], '***')}")

    try:
        conn = psycopg2.connect(conn_url)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()

        # Check if DB already exists
        cursor.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (db_name,)
        )
        exists = cursor.fetchone()

        if exists:
            print(f"Database '{db_name}' already exists — skipping creation.")
        else:
            cursor.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(db_name)))
            print(f"Database '{db_name}' created successfully.")

        cursor.close()
        conn.close()

    except psycopg2.OperationalError as e:
        print(f"\nFailed to connect to PostgreSQL: {e}")
        print("\nTroubleshooting:")
        print("  1. Make sure PostgreSQL is running")
        print("  2. Check your DATABASE_URL in backend/.env")
        print(f"     Current: {settings.DATABASE_URL}")
        print("  3. Verify the password is correct for the postgres user")
        sys.exit(1)


def run_migrations() -> None:
    print("\nRunning Alembic migrations...")
    exit_code = os.system("alembic upgrade head")
    if exit_code != 0:
        print("Migration failed.")
        sys.exit(1)
    print("Migrations applied successfully.")


if __name__ == "__main__":
    print("=== AI Assessment Platform — Database Setup ===\n")
    create_database()
    run_migrations()
    print("\nSetup complete. You can now start the server with: python main.py")
