from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from email_validator import validate_email, EmailNotValidError

from ..extensions import db
from ..models import Company, Invoice

bp = Blueprint("companies", __name__, url_prefix="/api/companies")


@bp.get("")
@jwt_required()
def list_companies():
    companies = Company.query.order_by(Company.created_at.desc()).all()
    return jsonify({"companies": [c.to_dict(include_stats=True) for c in companies]})


@bp.post("")
@jwt_required()
def create_company():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()

    if not name or not email:
        return jsonify({"error": "Company name and email are required."}), 400

    try:
        validate_email(email, check_deliverability=False)
    except EmailNotValidError as exc:
        return jsonify({"error": f"Invalid email: {exc}"}), 400

    company = Company(
        name=name,
        email=email,
        contact_person=(data.get("contact_person") or "").strip() or None,
        phone=(data.get("phone") or "").strip() or None,
        address=(data.get("address") or "").strip() or None,
        gstin=(data.get("gstin") or "").strip() or None,
        notes=(data.get("notes") or "").strip() or None,
    )
    db.session.add(company)
    db.session.commit()
    return jsonify({"company": company.to_dict(include_stats=True)}), 201


@bp.get("/<company_id>")
@jwt_required()
def get_company(company_id):
    company = Company.query.get_or_404(company_id)
    invoices = (
        Invoice.query.filter_by(company_id=company_id)
        .order_by(Invoice.month.asc())
        .all()
    )
    data = company.to_dict(include_stats=True)
    data["invoices"] = [i.to_dict() for i in invoices]
    return jsonify({"company": data})


@bp.put("/<company_id>")
@jwt_required()
def update_company(company_id):
    company = Company.query.get_or_404(company_id)
    data = request.get_json(silent=True) or {}

    if "email" in data and data["email"]:
        try:
            validate_email(data["email"], check_deliverability=False)
        except EmailNotValidError as exc:
            return jsonify({"error": f"Invalid email: {exc}"}), 400
        company.email = data["email"].strip().lower()

    for field in ["name", "contact_person", "phone", "address", "gstin", "notes"]:
        if field in data:
            setattr(company, field, (data[field] or "").strip() or None)

    db.session.commit()
    return jsonify({"company": company.to_dict(include_stats=True)})


@bp.delete("/<company_id>")
@jwt_required()
def delete_company(company_id):
    company = Company.query.get_or_404(company_id)
    db.session.delete(company)
    db.session.commit()
    return jsonify({"success": True})


@bp.get("/<company_id>/monthly-history")
@jwt_required()
def monthly_history(company_id):
    """Data for the per-company payment chart: amount paid/pending per month."""
    Company.query.get_or_404(company_id)
    invoices = (
        Invoice.query.filter_by(company_id=company_id)
        .order_by(Invoice.month.asc())
        .all()
    )
    history = [
        {
            "month": inv.month,
            "amount": inv.amount,
            "status": inv.status,
            "paid_at": inv.paid_at.isoformat() if inv.paid_at else None,
        }
        for inv in invoices
    ]
    return jsonify({"history": history})
