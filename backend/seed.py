"""Run once (locally or via Render's shell) to create the first admin login:

    python seed.py

Reads ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME from the environment.
Safe to re-run: it will skip creation if that admin email already exists.
"""
import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import AdminUser  # noqa: E402

app = create_app()

with app.app_context():
    email = app.config["ADMIN_EMAIL"].strip().lower()
    existing = AdminUser.query.filter_by(email=email).first()
    if existing:
        print(f"Admin user already exists: {email}")
    else:
        user = AdminUser(name=app.config["ADMIN_NAME"], email=email)
        user.set_password(app.config["ADMIN_PASSWORD"])
        db.session.add(user)
        db.session.commit()
        print(f"Created admin user: {email}")
        print("Log in with the password from ADMIN_PASSWORD in your .env (change it after first login).")
