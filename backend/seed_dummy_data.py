"""Populate the database with realistic dummy data for local testing/demos.

Creates a handful of companies, each with several months of invoices in a mix
of statuses (paid / pending / email_sent), so the dashboard, company charts,
and Send Emails page all have something to show.

Usage:
    cd backend
    venv\\Scripts\\activate       (Windows)  or  source venv/bin/activate  (Mac/Linux)
    python seed_dummy_data.py

Safe to re-run: it skips companies that already exist (matched by email).
Run seed.py first if you haven't created your admin login yet — this script
does not touch the AdminUser table.
"""
import random
from datetime import datetime, timedelta

from dotenv import load_dotenv

load_dotenv()

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import Company, Invoice  # noqa: E402

app = create_app()

DUMMY_COMPANIES = [
    {
        "name": "Acme Traders Pvt Ltd",
        "email": "payments@acmetraders.example",
        "contact_person": "Rahul Sharma",
        "phone": "+91-98765-43210",
        "address": "12 MG Road, Bengaluru, Karnataka 560001",
        "gstin": "29AACCA1234B1Z5",
    },
    {
        "name": "Nimbus Retail Solutions",
        "email": "accounts@nimbusretail.example",
        "contact_person": "Priya Menon",
        "phone": "+91-98123-45678",
        "address": "45 Anna Salai, Chennai, Tamil Nadu 600002",
        "gstin": "33AACCN5678C1Z2",
    },
    {
        "name": "Vertex Industrial Supplies",
        "email": "finance@vertexindustrial.example",
        "contact_person": "Karan Mehta",
        "phone": "+91-99887-66554",
        "address": "78 Sector 18, Gurugram, Haryana 122001",
        "gstin": "06AACCV9012D1Z8",
    },
    {
        "name": "Bluewave Logistics",
        "email": "billing@bluewavelogistics.example",
        "contact_person": "Anita Desai",
        "phone": "+91-97654-32109",
        "address": "23 Marine Drive, Mumbai, Maharashtra 400002",
        "gstin": "27AACCB3456E1Z1",
    },
]

PRODUCT_SAMPLES = [
    "Industrial sensors — batch #221, 500 units",
    "Monthly SaaS subscription — Automation Suite",
    "Packaging materials — Q3 restock",
    "On-site technical support — 3 visits",
    "Custom firmware development — milestone 2",
    "Warehouse automation hardware — 10 units",
]


def months_back(n):
    """Return 'YYYY-MM' string for n months before the current month."""
    today = datetime.utcnow().replace(day=1)
    year = today.year
    month = today.month - n
    while month <= 0:
        month += 12
        year -= 1
    return f"{year}-{month:02d}"


def random_invoice_number():
    stamp = datetime.utcnow().strftime("%Y%m%d")
    suffix = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=5))
    return f"INV-{stamp}-{suffix}"


def build_invoices_for_company():
    """Create 4 months of history: older months mostly paid, most recent pending."""
    invoices = []
    statuses = ["paid", "paid", "email_sent", "pending"]  # oldest -> newest
    for i, status in enumerate(statuses):
        months_ago = len(statuses) - 1 - i  # i=0 -> 3 months back (oldest), i=3 -> current month
        month = months_back(months_ago)
        amount = round(random.uniform(15000, 95000), 2)
        inv = Invoice(
            month=month,
            amount=amount,
            currency="INR",
            product_details=random.choice(PRODUCT_SAMPLES),
            invoice_number=random_invoice_number(),
            status=status,
        )
        if status == "paid":
            inv.paid_at = datetime.utcnow() - timedelta(days=random.randint(2, 60))
        if status in ("email_sent", "paid"):
            inv.last_emailed_at = datetime.utcnow() - timedelta(days=random.randint(1, 10))
        invoices.append(inv)
    return invoices


with app.app_context():
    created_companies = 0
    created_invoices = 0

    for data in DUMMY_COMPANIES:
        existing = Company.query.filter_by(email=data["email"]).first()
        if existing:
            print(f"Skipping (already exists): {data['name']}")
            continue

        company = Company(**data)
        db.session.add(company)
        db.session.flush()  # get company.id before creating invoices

        for inv in build_invoices_for_company():
            inv.company_id = company.id
            db.session.add(inv)
            created_invoices += 1

        created_companies += 1
        print(f"Created: {data['name']} ({data['email']})")

    db.session.commit()

    print()
    print(f"Done. Added {created_companies} companies and {created_invoices} invoices.")
    print("Start the backend (python run.py) and log in to the frontend to see them.")
