import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr

from flask import current_app


class EmailSendError(Exception):
    pass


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
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
            server.starttls(context=context)
            server.login(sender, app_password)
            server.sendmail(sender, [to_email], msg.as_string())
    except (smtplib.SMTPException, OSError) as exc:
        raise EmailSendError(str(exc)) from exc
