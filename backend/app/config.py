import os
from datetime import timedelta

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key-change-me")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "dev-jwt-secret-change-me")
    TOKEN_SIGNING_SECRET = os.environ.get("TOKEN_SIGNING_SECRET", "dev-token-secret-change-me")

    db_url = os.environ.get("DATABASE_URL", f"sqlite:///{os.path.join(BASE_DIR, 'instance', 'app.db')}")
    # Render / some hosts hand out sqlite:// relative urls fine, but normalize just in case
    SQLALCHEMY_DATABASE_URI = db_url
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=8)
    JWT_TOKEN_LOCATION = ["headers"]

    COMPANY_NAME = os.environ.get("COMPANY_NAME", "DeepAI Automation Technologies")
    COMPANY_SUPPORT_EMAIL = os.environ.get("COMPANY_SUPPORT_EMAIL", "lokespy000@gmail.com")

    GMAIL_SENDER = os.environ.get("GMAIL_SENDER", "")
    GMAIL_APP_PASSWORD = os.environ.get("GMAIL_APP_PASSWORD", "")

    FRONTEND_BASE_URL = os.environ.get("FRONTEND_BASE_URL", "http://localhost:5173")
    BACKEND_BASE_URL = os.environ.get("BACKEND_BASE_URL", "http://localhost:5000")

    PAYMENT_TOKEN_EXPIRY_HOURS = int(os.environ.get("PAYMENT_TOKEN_EXPIRY_HOURS", 72))
    OTP_EXPIRY_MINUTES = int(os.environ.get("OTP_EXPIRY_MINUTES", 10))
    OTP_MAX_ATTEMPTS = int(os.environ.get("OTP_MAX_ATTEMPTS", 5))

    CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

    ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@deepai-automation.com")
    ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "ChangeMe123!")
    ADMIN_NAME = os.environ.get("ADMIN_NAME", "Admin")
