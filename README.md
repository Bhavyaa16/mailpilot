# MailPilot

Sorts your Gmail into categories with a machine learning model, shows the results on a dashboard, and sends simple email campaigns.

| Part | Built with | Port |
| --- | --- | --- |
| Frontend | React, Vite, Tailwind CSS | 5173 |
| Backend | Node.js, Express, MongoDB | 5000 |
| ML service | Python, Flask, scikit-learn | 8000 |

## How it works

- **Login:** short-lived access and rotating refresh tokens in `httpOnly` cookies. Refresh tokens are stored only as hashes.
- **Gmail:** read-only access. Google tokens are encrypted (AES-256-GCM) and never sent to the browser.
- **Scanning:** runs in the background with live progress. It stays within Google's limit of about 300 emails a minute, and saved emails are never downloaded twice.
- **Classifying:** a logistic regression model labels emails in batches. If the model changes, saved emails are re-classified without going back to Gmail.
- **Campaigns:** upload CSV or Excel recipients, send through Brevo, and track opens and clicks with a webhook.

## Set up

You need Node.js 22, Python 3.13, a MongoDB database, a Google OAuth client with the Gmail API enabled, and a Brevo key for campaigns.

```bash
npm install
cd backend
npm install
cp .env.example .env    # then fill it in
cd ../GmailClassifierML
python -m venv venv
venv\Scripts\pip install -r requirements.txt
```

In Google Cloud, add `http://localhost:5000/auth/google/callback` as an authorised redirect URI.

On Windows, run `start-all.bat` to start everything, then open http://localhost:5173.

For campaign tracking, set the Brevo webhook to `https://<your-ngrok-domain>/brevo-webhook?token=<BREVO_WEBHOOK_TOKEN>`.

## Tests

```bash
cd backend
npm test
```

Tests use a temporary database and never contact Google or Brevo. The first run downloads MongoDB.
