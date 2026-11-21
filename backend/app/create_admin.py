import asyncio
import getpass

from app.config import get_settings
from app.database.factory import create_repository
from app.security.password import hash_password


async def main():
    email = input("Admin email: ").strip()
    pw = getpass.getpass("Password (min 10 chars): ")
    if len(pw) < 10:
        raise SystemExit("Password too short")
    repo = create_repository(get_settings())
    await repo.connect()
    try:
        uid = await repo.create_user(email, hash_password(pw), "Administrator", "ADMIN", None)
        print("Created admin with id", uid)
    finally:
        await repo.disconnect()


asyncio.run(main())