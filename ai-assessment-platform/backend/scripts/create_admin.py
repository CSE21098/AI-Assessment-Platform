"""
Create initial admin user.
Usage: python scripts/create_admin.py --email admin@example.com --password AdminPass1
"""
import asyncio
import argparse
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.user import User, UserRole
from app.auth.security import hash_password


async def create_admin(email: str, password: str) -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == email))
        existing = result.scalar_one_or_none()
        if existing:
            if existing.role != UserRole.admin:
                existing.role = UserRole.admin
                await db.commit()
                print(f"Promoted {email} to admin")
            else:
                print(f"{email} is already an admin")
            return

        user = User(
            email=email,
            password_hash=hash_password(password),
            role=UserRole.admin,
        )
        db.add(user)
        await db.commit()
        print(f"Admin user created: {email}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create admin user")
    parser.add_argument("--email",    required=True, help="Admin email")
    parser.add_argument("--password", required=True, help="Admin password")
    args = parser.parse_args()
    asyncio.run(create_admin(args.email, args.password))
