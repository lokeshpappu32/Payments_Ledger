import uuid
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

from .extensions import db


def gen_uuid():
    return str(uuid.uuid4())


class AdminUser(db.Model):
    __tablename__ = "admin_users"

    id = db.Column(db.String(36), primary_key=True, default=gen_uuid)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, raw_password):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email}


class Company(db.Model):
    __tablename__ = "companies"

    id = db.Column(db.String(36), primary_key=True, default=gen_uuid)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=False, index=True)
    contact_person = db.Column(db.String(255))
    phone = db.Column(db.String(50))
    address = db.Column(db.String(500))
    gstin = db.Column(db.String(50))
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    invoices = db.relationship("Invoice", backref="company", lazy=True, cascade="all, delete-orphan")

    def to_dict(self, include_stats=False):
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "contact_person": self.contact_person,
            "phone": self.phone,
            "address": self.address,
            "gstin": self.gstin,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_stats:
            pending = sum(i.amount for i in self.invoices if i.status in ("pending", "email_sent"))
            paid = sum(i.amount for i in self.invoices if i.status == "paid")
            data["pending_amount"] = round(pending, 2)
            data["paid_amount"] = round(paid, 2)
            data["invoice_count"] = len(self.invoices)
        return data


class Invoice(db.Model):
    """One billing record for a company for a given month / product."""

    __tablename__ = "invoices"

    id = db.Column(db.String(36), primary_key=True, default=gen_uuid)
    company_id = db.Column(db.String(36), db.ForeignKey("companies.id"), nullable=False)

    month = db.Column(db.String(7), nullable=False)  # "YYYY-MM"
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(10), default="INR")
    product_details = db.Column(db.Text)
    invoice_number = db.Column(db.String(50), unique=True)

    status = db.Column(db.String(20), default="pending")  # pending | email_sent | paid | cancelled
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    paid_at = db.Column(db.DateTime)
    last_emailed_at = db.Column(db.DateTime)

    payment_tokens = db.relationship("PaymentToken", backref="invoice", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "company_id": self.company_id,
            "company_name": self.company.name if self.company else None,
            "company_email": self.company.email if self.company else None,
            "month": self.month,
            "amount": self.amount,
            "currency": self.currency,
            "product_details": self.product_details,
            "invoice_number": self.invoice_number,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "paid_at": self.paid_at.isoformat() if self.paid_at else None,
            "last_emailed_at": self.last_emailed_at.isoformat() if self.last_emailed_at else None,
        }


class PaymentToken(db.Model):
    """Secure single-use payment session: link token + OTP, tied to one invoice."""

    __tablename__ = "payment_tokens"

    id = db.Column(db.String(36), primary_key=True, default=gen_uuid)
    invoice_id = db.Column(db.String(36), db.ForeignKey("invoices.id"), nullable=False)

    token = db.Column(db.String(128), unique=True, nullable=False, index=True)  # HMAC-SHA256 hex digest
    nonce = db.Column(db.String(64), nullable=False)  # random component used to derive the token

    otp_hash = db.Column(db.String(128))  # SHA-256 hash of the current OTP, never store plaintext
    otp_expires_at = db.Column(db.DateTime)
    otp_attempts = db.Column(db.Integer, default=0)
    otp_verified = db.Column(db.Boolean, default=False)

    token_verified_at = db.Column(db.DateTime)  # first time the link itself was opened/validated
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, default=False)  # true once payment completed with this session

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_public_dict(self):
        return {
            "invoice_number": self.invoice.invoice_number,
            "company_name": self.invoice.company.name,
            "amount": self.invoice.amount,
            "currency": self.invoice.currency,
            "month": self.invoice.month,
            "product_details": self.invoice.product_details,
            "otp_verified": self.otp_verified,
            "status": self.invoice.status,
        }