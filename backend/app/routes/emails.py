from datetime import datetime

from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import Invoice, PaymentToken
from ..utils import security
from ..utils.email_service import send_email, EmailSendError
from ..utils.templates import payment_request_email

bp = Blueprint("emails", __name__, url_prefix="/api/emails")


def _create_payment_link_and_send(invoice):
    """Create (or refresh) a PaymentToken for an invoice and email the payment link."""
    secret = current_app.config["TOKEN_SIGNING_SECRET"]
    nonce = security.generate_nonce()
    token = security.derive_token(secret, invoice.id, nonce)
    expires_at = security.new_expiry(hours=current_app.config["PAYMENT_TOKEN_EXPIRY_HOURS"])

    payment_token = PaymentToken(
        invoice_id=invoice.id,
        token=token,
        nonce=nonce,
        expires_at=expires_at,
    )
    db.session.add(payment_token)

    pay_url = f"{current_app.config['FRONTEND_BASE_URL']}/pay/{token}"

    html = payment_request_email(
        company_name_sender=current_app.config["COMPANY_NAME"],
        support_email=current_app.config["COMPANY_SUPPORT_EMAIL"],
        recipient_company=invoice.company,
        invoice=invoice,
        pay_url=pay_url,
    )

    send_email(
        to_email=invoice.company.email,
        subject=f"Payment Request from {current_app.config['COMPANY_NAME']} — Invoice {invoice.invoice_number}",
        html_body=html,
    )

    invoice.status = "email_sent"
    invoice.last_emailed_at = datetime.utcnow()


@bp.post("/send/<invoice_id>")
@jwt_required()
def send_single(invoice_id):
    invoice = Invoice.query.get_or_404(invoice_id)
    if invoice.status == "paid":
        return jsonify({"error": "This invoice is already marked as paid."}), 400

    try:
        _create_payment_link_and_send(invoice)
        db.session.commit()
    except EmailSendError as exc:
        db.session.rollback()
        return jsonify({"error": f"Failed to send email: {exc}"}), 502

    return jsonify({"invoice": invoice.to_dict()})


@bp.post("/send-bulk")
@jwt_required()
def send_bulk():
    """Send payment request emails to every company with a pending invoice."""
    data = request.get_json(silent=True) or {}
    month = data.get("month")  # optional filter

    query = Invoice.query.filter(Invoice.status.in_(["pending", "email_sent"]))
    if month:
        query = query.filter_by(month=month)
    invoices = query.all()

    results = {"sent": [], "failed": []}
    for invoice in invoices:
        try:
            _create_payment_link_and_send(invoice)
            db.session.commit()
            results["sent"].append(invoice.invoice_number)
        except EmailSendError as exc:
            db.session.rollback()
            results["failed"].append({"invoice_number": invoice.invoice_number, "error": str(exc)})

    return jsonify(results)
