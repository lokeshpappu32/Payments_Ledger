import random
import string
from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Company, Invoice

bp = Blueprint("invoices", __name__, url_prefix="/api/invoices")


def _generate_invoice_number():
    stamp = datetime.utcnow().strftime("%Y%m%d")
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"INV-{stamp}-{suffix}"


@bp.get("")
@jwt_required()
def list_invoices():
    status = request.args.get("status")
    month = request.args.get("month")
    query = Invoice.query
    if status:
        query = query.filter_by(status=status)
    if month:
        query = query.filter_by(month=month)
    invoices = query.order_by(Invoice.created_at.desc()).all()
    return jsonify({"invoices": [i.to_dict() for i in invoices]})


@bp.post("")
@jwt_required()
def create_invoice():
    """Add money owed by a company for a given month (also used for 'add new charge')."""
    data = request.get_json(silent=True) or {}
    company_id = data.get("company_id")
    amount = data.get("amount")
    month = (data.get("month") or "").strip()

    if not company_id or amount is None or not month:
        return jsonify({"error": "company_id, amount and month are required."}), 400

    company = Company.query.get(company_id)
    if not company:
        return jsonify({"error": "Company not found."}), 404

    try:
        amount = float(amount)
        if amount <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"error": "Amount must be a positive number."}), 400

    invoice = Invoice(
        company_id=company_id,
        month=month,
        amount=amount,
        currency=data.get("currency", "INR"),
        product_details=(data.get("product_details") or "").strip() or None,
        invoice_number=_generate_invoice_number(),
        status="pending",
    )
    db.session.add(invoice)
    db.session.commit()
    return jsonify({"invoice": invoice.to_dict()}), 201


@bp.put("/<invoice_id>")
@jwt_required()
def update_invoice(invoice_id):
    invoice = Invoice.query.get_or_404(invoice_id)
    data = request.get_json(silent=True) or {}

    if "amount" in data:
        try:
            amount = float(data["amount"])
            if amount <= 0:
                raise ValueError
            invoice.amount = amount
        except (TypeError, ValueError):
            return jsonify({"error": "Amount must be a positive number."}), 400

    for field in ["month", "product_details", "currency"]:
        if field in data:
            setattr(invoice, field, data[field])

    db.session.commit()
    return jsonify({"invoice": invoice.to_dict()})


@bp.post("/<invoice_id>/mark-paid")
@jwt_required()
def mark_paid(invoice_id):
    """Manually mark an invoice as paid (e.g. paid via bank transfer outside the portal)."""
    invoice = Invoice.query.get_or_404(invoice_id)
    invoice.status = "paid"
    invoice.paid_at = datetime.utcnow()
    db.session.commit()
    return jsonify({"invoice": invoice.to_dict()})


@bp.delete("/<invoice_id>")
@jwt_required()
def delete_invoice(invoice_id):
    invoice = Invoice.query.get_or_404(invoice_id)
    db.session.delete(invoice)
    db.session.commit()
    return jsonify({"success": True})


@bp.get("/summary")
@jwt_required()
def summary():
    invoices = Invoice.query.all()
    total_pending = sum(i.amount for i in invoices if i.status in ("pending", "email_sent"))
    total_paid = sum(i.amount for i in invoices if i.status == "paid")
    companies_count = Company.query.count()
    pending_count = sum(1 for i in invoices if i.status in ("pending", "email_sent"))
    return jsonify(
        {
            "total_pending": round(total_pending, 2),
            "total_paid": round(total_paid, 2),
            "companies_count": companies_count,
            "pending_invoice_count": pending_count,
        }
    )
