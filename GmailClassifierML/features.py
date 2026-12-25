"""Turns an email into model input. Training and the live service share this."""
import re


def sender_domain(sender):
    match = re.search(r"@([\w.-]+)", sender or "")
    return match.group(1).lower() if match else ""


def to_text(email):
    sender = email.get("from") or ""
    name = re.sub(r"<.*>", "", sender)
    text = f"{name} {email.get('subject') or ''} {email.get('snippet') or ''}".lower()
    text = re.sub(r"https?://\S+", " linktoken ", text)
    text = re.sub(r"\d+", " numtoken ", text)
    # Joined up, so a domain counts as one word: linkedin.com -> dom_linkedin_com
    parts = sender_domain(sender).split(".")[-2:]
    domain = "dom_" + re.sub(r"\W", "_", "_".join(parts)) if parts[0] else ""
    return f"{domain} {text}"
