"""
Payment-link security.

Design:
    1. When an admin sends a payment email, the server creates a PaymentToken
       row for that invoice: a random `nonce` is generated, and the actual
       link token is:

           token = HMAC_SHA256(TOKEN_SIGNING_SECRET, invoice_id + ":" + nonce)

       Only the resulting hex digest is put in the email link
       (/pay/<token>) and stored in the database. The nonce/invoice_id are
       never exposed in the URL, so the token cannot be forged or predicted
       from the link alone -- an attacker who spoofs a lookalike sender
       domain (e.g. "rnicorsoft" style tricks) still cannot mint a token
       that matches a row in our database, because they don't know
       TOKEN_SIGNING_SECRET.

    2. When the recipient opens the link, the backend re-derives the HMAC
       from the stored invoice_id + nonce and compares it against the
       token column using a constant-time comparison. This "recompute and
       compare" step (rather than a bare row lookup) means a raw SQL
       injection or DB leak alone isn't enough to mint valid new tokens --
       the signing secret is required too.

    3. Only after that check succeeds do we generate a one-time 6-digit
       OTP, hash it (SHA-256) and store only the hash + an expiry
       timestamp. The OTP is emailed separately from the link. The
       plaintext OTP is never persisted.

    4. Both the token and the OTP have expiries, and the OTP has a
       limited number of attempts, to reduce replay / brute-force risk.
"""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta


def generate_nonce():
    return secrets.token_hex(24)


def derive_token(secret_key, invoice_id, nonce):
    message = f"{invoice_id}:{nonce}".encode("utf-8")
    return hmac.new(secret_key.encode("utf-8"), message, hashlib.sha256).hexdigest()


def verify_token(secret_key, invoice_id, nonce, candidate_token):
    expected = derive_token(secret_key, invoice_id, nonce)
    return hmac.compare_digest(expected, candidate_token)


def generate_otp():
    """Cryptographically random 6-digit OTP, zero-padded."""
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(otp, salt):
    return hashlib.sha256(f"{salt}:{otp}".encode("utf-8")).hexdigest()


def verify_otp(otp, salt, otp_hash):
    if not otp_hash:
        return False
    candidate = hash_otp(otp, salt)
    return hmac.compare_digest(candidate, otp_hash)


def new_expiry(hours=0, minutes=0):
    return datetime.utcnow() + timedelta(hours=hours, minutes=minutes)


def is_expired(dt):
    if dt is None:
        return True
    return datetime.utcnow() > dt
