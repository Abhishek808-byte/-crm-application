import os
import smtplib
from email.mime.text import MIMEText


async def _send_via_smtp(email: dict, host: str, port: int, user: str, password: str, tls_kwargs: dict | None = None) -> dict:
    msg = MIMEText(email.get("body", ""), "plain")
    msg["From"]    = user
    msg["To"]      = email.get("to", "")
    msg["Subject"] = email.get("subject", "")

    with smtplib.SMTP(host, port) as smtp:
        smtp.ehlo()
        smtp.starttls()
        smtp.login(user, password)
        smtp.sendmail(user, [email.get("to", "")], msg.as_string())

    return {"accepted": [email.get("to", "")], "messageId": f"<{id(msg)}@{host}>"}


async def send_outbound_email(email: dict, provider: str | None = None) -> dict:
    provider = provider or os.getenv("EMAIL_PROVIDER", "mock")

    if provider == "gmail":
        user = os.getenv("EMAIL_FROM") or os.getenv("GMAIL_USER")
        pwd  = os.getenv("GMAIL_APP_PASSWORD")
        if not user or not pwd:
            raise ValueError("Gmail sending requires EMAIL_FROM and GMAIL_APP_PASSWORD in .env")
        info = await _send_via_smtp(email, "smtp.gmail.com", 587, user, pwd)
        return {"provider": "gmail", "response": info}

    if provider == "outlook":
        user = os.getenv("EMAIL_FROM") or os.getenv("OUTLOOK_USER")
        pwd  = os.getenv("OUTLOOK_APP_PASSWORD")
        if not user or not pwd:
            raise ValueError("Outlook sending requires EMAIL_FROM and OUTLOOK_APP_PASSWORD in .env")
        info = await _send_via_smtp(email, "smtp.office365.com", 587, user, pwd)
        return {"provider": "outlook", "response": info}

    # default mock
    return {"provider": "mock", "response": {"ok": True, "message": "EMAIL_PROVIDER is mock; email marked sent but not delivered."}}
