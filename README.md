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
- **Classifying:** a TF-IDF and logistic regression model sorts emails into eight categories, in batches. If the model changes, saved emails are re-classified without going back to Gmail.
- **Corrections:** "Wrong category?" fixes an email for good and saves it as a training example.
- **Job tracker:** finds applications you made and sorts them into Applied, Test, Interview, Offer and Rejected. It uses plain rules on your own server, ignores job adverts, and lets you edit, add or remove cards.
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

## The model

The original model did badly on a real inbox, so it was retrained:

1. An open LLM on Groq labelled saved emails once, with numbers, addresses and links removed first (`backend/scripts/labelEmails.js`).
2. It also wrote made-up emails for rare categories such as job and personal (`generateExamples.js`). These are used for training only, never for scoring.
3. `GmailClassifierML/train.py --save` compares the models and saves the new one. `backend/scripts/reclassify.js` then re-sorts saved emails.

To include your own corrections, run `node scripts/exportCorrections.js` in `backend` before `train.py`. They replace the LLM's labels.

| Test | Original | Retrained |
| --- | --- | --- |
| Newest 198 emails, after training on older ones | 27% | 89% |
| Emails from senders never seen in training | 24% | 59% (average of four splits, 54% to 69%) |
| 23 hand-written emails (`probes.json`) | 9 | 19 |

The percentages are agreement with the LLM's labels, not accuracy checked by a person. Personal, forum and spam emails were rare in the real data, so results for those are weaker.

The retrained model learns words from private emails, so it is not in this repository. Without it, the service uses the original model.

## Tests

```bash
cd backend
npm test

cd ../GmailClassifierML
venv\Scripts\python -m pytest
```

Tests use a temporary database and never contact Google or Brevo. The first run downloads MongoDB.
