import smtplib
import socket
import ssl
from contextlib import contextmanager
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr

from flask import current_app


class EmailSendError(Exception):
    pass


@contextmanager
def _force_ipv4_dns():
    """Force socket.getaddrinfo to only return IPv4 results.

    Some hosts (Render's free/starter tiers among them) have no outbound
    IPv6 route. smtp.gmail.com has both an A (IPv4) and AAAA (IPv6)
    record, and Python's default connection logic can try the IPv6
    address first, failing immediately with OSError: [Errno 101]
    Network is unreachable -- even though the IPv4 route works fine.
    This temporarily patches getaddrinfo (for the duration of the SMTP
    call only) to skip IPv6 results, then restores the original.
    """
    original_getaddrinfo = socket.getaddrinfo

    def ipv4_only_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
        return original_getaddrinfo(host, port, socket.AF_INET, type, proto, flags)

    socket.getaddrinfo = ipv4_only_getaddrinfo
    try:
        yield
    finally:
        socket.getaddrinfo = original_getaddrinfo


def send_email(to_email, subject, html_body, text_body=None):
    """Send an email via Gmail SMTP using an App Password.

    Requires GMAIL_SENDER + GMAIL_APP_PASSWORD env vars. The Gmail account
    must have 2-Step Verification enabled and an App Password generated at
    https://myaccount.google.com/apppasswords -- do NOT use the normal
    account password here.
    """
    sender = current_app.config["GMAIL_SENDER"]
    app_password = current_app.config["GMAIL_APP_PASSWORD"]
    company_name = current_app.config["COMPANY_NAME"]

    if not sender or not app_password:
        raise EmailSendError(
            "Email is not configured. Set GMAIL_SENDER and GMAIL_APP_PASSWORD in the environment."
        )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = formataddr((company_name, sender))
    msg["To"] = to_email

    if text_body:
        msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    context = ssl.create_default_context()
    try:
        with _force_ipv4_dns():
            with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
                server.starttls(context=context)
                server.login(sender, app_password)
                server.sendmail(sender, [to_email], msg.as_string())
    except (smtplib.SMTPException, OSError) as exc:
        raise EmailSendError(str(exc)) from exc