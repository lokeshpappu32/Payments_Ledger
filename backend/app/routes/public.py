from datetime import datetime

from flask import Blueprint, request, jsonify, current_app

from ..extensions import db, limiter
from ..models import Invoice, PaymentToken
from ..utils import security
from ..utils.email_service import send_email, EmailSendError
from ..utils.templates import otp_email, payment_confirmation_email

bp = Blueprint("public", __name__, url_prefix="/api/public")


def _lookup_valid_token(token):
    """Look up a PaymentToken row and re-derive its HMAC from stored
    invoice_id + nonce to confirm it matches the token in the URL. This
    means a bare database read is not sufficient to mint working tokens --
    the TOKEN_SIGNING_SECRET is required to produce a match, which
    protects against tampered or guessed links."""
    row = PaymentToken.query.filter_by(token=token).first()
    if not row:
        return None, "This payment link is invalid."

    secret = current_app.config["TOKEN_SIGNING_SECRET"]
    if not security.verify_token(secret, row.invoice_id, row.nonce, token):
        return None, "This payment link failed verification."

    if row.used:
        return None, "This payment link has already been used."

    if security.is_expired(row.expires_at):
        return None, "This payment link has expired. Please request a new one."

    return row, None


@bp.get("/payment/<token>")
@limiter.limit("30 per minute")
def get_payment_session(token):
    row, error = _lookup_valid_token(token)
    if error:
        return jsonify({"error": error}), 400

    if not row.token_verified_at:
        row.token_verified_at = datetime.utcnow()
        db.session.commit()

    return jsonify({"session": row.to_public_dict()})


@bp.post("/payment/<token>/send-otp")
@limiter.limit("5 per minute")
def send_otp(token):
    row, error = _lookup_valid_token(token)
    if error:
        return jsonify({"error": error}), 400

    otp = security.generate_otp()
    row.otp_hash = security.hash_otp(otp, row.id)
    row.otp_expires_at = security.new_expiry(minutes=current_app.config["OTP_EXPIRY_MINUTES"])
    row.otp_attempts = 0
    row.otp_verified = False

    html = otp_email(
        company_name_sender=current_app.config["COMPANY_NAME"],
        support_email=current_app.config["COMPANY_SUPPORT_EMAIL"],
        recipient_company=row.invoice.company,
        otp=otp,
        expiry_minutes=current_app.config["OTP_EXPIRY_MINUTES"],
    )

    try:
        send_email(
            to_email=row.invoice.company.email,
            subject=f"Your one-time passcode — {current_app.config['COMPANY_NAME']}",
            html_body=html,
        )
    except EmailSendError as exc:
        db.session.rollback()
        return jsonify({"error": f"Failed to send OTP: {exc}"}), 502

    db.session.commit()
    return jsonify({"success": True, "expires_in_minutes": current_app.config["OTP_EXPIRY_MINUTES"]})


@bp.post("/payment/<token>/verify-otp")
@limiter.limit("10 per minute")
def verify_otp(token):
    row, error = _lookup_valid_token(token)
    if error:
        return jsonify({"error": error}), 400

    data = request.get_json(silent=True) or {}
    otp = (data.get("otp") or "").strip()

    if not otp:
        return jsonify({"error": "OTP is required."}), 400

    max_attempts = current_app.config["OTP_MAX_ATTEMPTS"]
    if row.otp_attempts >= max_attempts:
        return jsonify({"error": "Too many incorrect attempts. Please request a new OTP."}), 429

    if security.is_expired(row.otp_expires_at):
        return jsonify({"error": "OTP has expired. Please request a new one."}), 400

    if not security.verify_otp(otp, row.id, row.otp_hash):
        row.otp_attempts += 1
        db.session.commit()
        remaining = max(max_attempts - row.otp_attempts, 0)
        return jsonify({"error": f"Incorrect OTP. {remaining} attempt(s) remaining."}), 400

    row.otp_verified = True
    db.session.commit()
    return jsonify({"success": True, "session": row.to_public_dict()})


@bp.post("/payment/<token>/pay")
@limiter.limit("10 per minute")
def pay(token):
    """Dummy payment gateway confirmation. In production this would be
    replaced by a real gateway webhook/callback (Razorpay, PayU, etc.)."""
    row, error = _lookup_valid_token(token)
    if error:
        return jsonify({"error": error}), 400

    if not row.otp_verified:
        return jsonify({"error": "OTP verification is required before payment."}), 403

    invoice = row.invoice
    invoice.status = "paid"
    invoice.paid_at = datetime.utcnow()
    row.used = True
    db.session.commit()

    try:
        html = payment_confirmation_email(
            company_name_sender=current_app.config["COMPANY_NAME"],
            support_email=current_app.config["COMPANY_SUPPORT_EMAIL"],
            recipient_company=invoice.company,
            invoice=invoice,
        )
        send_email(
            to_email=invoice.company.email,
            subject=f"Payment Received — Invoice {invoice.invoice_number}",
            html_body=html,
        )
    except EmailSendError:
        pass  # payment already recorded; email is best-effort

    return jsonify({"success": True, "session": row.to_public_dict()})
