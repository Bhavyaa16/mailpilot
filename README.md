# MailPilot: Gmail Classifier and Gmail Campaigns

My inbox was a mix of job replies, login codes, offers and newsletters, so I built an app that sorts it. MailPilot reads your Gmail, puts each email into one of eight categories with its own machine learning model, and shows the result on a dashboard. It can also send email campaigns from your own Gmail address.

[![MailPilot demo: scanning, charts, reading an email, fixing a category, sending a campaign and seeing who opened it](docs/mailpilot-demo.webp)](docs/mailpilot-demo.mp4)

*Click the demo to watch it in Full HD.*

![Dashboard with a category chart and the email table](docs/screenshots/dashboard.png)

*All names, emails and numbers in the video and screenshots are made up.*

> **For test users only.** This is a personal project, and Google has to verify an app before the public can use it to read Gmail. Until then, only Gmail accounts I have added as test users can sign in with Google. You can still run your own copy with the steps below.

## What it does

- **Sorts email** into updates, promotions, job, personal, social media, forum, verification codes and spam.
- **Shows the full email** inside the app, in dark colours. Scripts never run, and outside images stay blocked until you ask for them.
- **Learns from corrections.** Press "Wrong category?" to fix an email. The fix is kept, and can be used the next time the model is trained.
- **Sends campaigns** to a CSV or Excel list, with each person's name filled in and a live progress bar.

| Reading an email | Campaign results |
| --- | --- |
| ![An open email in the table](docs/screenshots/read-email.png) | ![Campaign analytics page](docs/screenshots/campaign.png) |

## How it fits together

```mermaid
flowchart LR
    UI["React app"] <--> API["Express API"]
    API <--> DB[("MongoDB")]
    API <--> ML["Flask service<br/>scikit-learn model"]
    API <--> G["Gmail API"]
```

| Part | Built with | Port |
| --- | --- | --- |
| Frontend | React, Vite, Tailwind CSS, Recharts | 5173 |
| Backend | Node.js, Express, MongoDB | 5000 |
| ML service | Python, Flask, scikit-learn | 8000 |

A few details:

- **Login** uses short-lived access tokens and rotating refresh tokens in `httpOnly` cookies. If an old refresh token is used again, that login is ended.
- **Google tokens** are encrypted with AES-256-GCM and never reach the browser. Permission to send email is only asked for when you send a campaign.
- **Scans** run in the background and stay within Google's limit, which works out at about 300 new emails a minute. The dashboard shows only the latest scan, and emails already saved are not downloaded again.
- **Campaigns** send one email at a time, up to 400 a day. If the server stops halfway, nobody gets the same email twice.

## Tools used

**Website**

| Tool | What it does here |
| --- | --- |
| React | Builds the pages |
| React Router | Moves between pages |
| Tailwind CSS | Styles the pages |
| Recharts | Draws the category charts |
| Axios | Lets the website talk to the backend |
| Vite | Runs and builds the website |

**Backend**

| Tool | What it does here |
| --- | --- |
| Node.js, Express | Handle every request |
| MongoDB, Mongoose | Store users, saved emails and campaigns |
| Gmail API | Reads emails and sends campaigns |
| Passport, Google OAuth 2.0 | "Continue With Google" |
| JWT in `httpOnly` cookies | Keeps users signed in |
| bcrypt | Hashes passwords before they are saved |
| AES-256-GCM | Encrypts the Google tokens |
| express-rate-limit | Limits repeated requests |
| Multer, csv-parser, SheetJS | Read the uploaded CSV and Excel lists |
| Nodemailer | Puts each campaign email together; Gmail sends it |

**Machine learning**

| Tool | What it does here |
| --- | --- |
| Flask | Runs the model as a small service of its own |
| scikit-learn | TF-IDF turns words into numbers, and logistic regression picks the category |
| An open LLM on Groq | Labelled the training emails once; not used when the app runs |

**Running and testing**

| Tool | What it does here |
| --- | --- |
| Docker Compose | Starts all three parts with one command |
| nginx, gunicorn | Serve the website and the model inside Docker |
| Jest, Supertest, pytest | Test the backend and the model |

## Run it yourself

The easy way needs only [Docker Desktop](https://www.docker.com/products/docker-desktop/). You use your own Google project and your own keys, so you don't need anything from me.

**1. Set up Google**

In [Google Cloud Console](https://console.cloud.google.com/), create a project and then:

- enable the Gmail API
- set up the OAuth consent screen and add your own Gmail as a test user
- create an OAuth client of type "Web application" with the redirect URI `http://localhost:5000/auth/google/callback`

**2. Fill in your settings**

Copy `backend/.env.example` to `backend/.env`, then fill it in:

| Setting | What to put there |
| --- | --- |
| `MONGO_URI` | your MongoDB connection string (the free Atlas tier is enough), or `mongodb://mongo:27017/mailpilot` to use a local database in Docker |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from the OAuth client you made |
| `JWT_SECRET`, `TOKEN_ENCRYPTION_KEY` | two different random keys, each 64 characters of 0-9 and a-f; `.env.example` has a command that makes them |

**3. Start**

```bash
docker compose up --build
```

If you chose the local database, use this instead:

```bash
docker compose --profile localdb up --build
```

Then open http://localhost:5173. The first build takes a while; later starts are quick. Press Ctrl+C to stop.

<details>
<summary>Run it without Docker (Windows)</summary>

You need Node.js 22, Python 3.13 and a MongoDB database. Starting in the project folder, in PowerShell:

```powershell
npm install

cd backend
npm install

cd ..\GmailClassifierML
python -m venv venv
venv\Scripts\pip install -r requirements.txt
```

Then run `start-all.bat`. `stop-all.bat` stops everything.

</details>

**Opens and clicks:** counting these needs an address the internet can reach, set as `PUBLIC_URL`. Without it, campaigns still send but are not tracked. I tested it with real Gmail accounts. Clicks are the number to trust. Opens are an estimate: Gmail can load the hidden image by itself, so the first 20 seconds are not counted, and opening or clicking your own copy in the Sent folder counts as the recipient.

## The model

My first model did badly on a real inbox, so I trained a new one:

1. An open LLM labelled about 1,000 real emails, once. Numbers, addresses and links were removed first.
2. It also wrote made-up examples for rare categories. These are used for training and never for scoring.
3. A small model (TF-IDF with logistic regression) learned from those labels. It runs on the project's own server, so sorting email needs no paid API.

| Test | First model | New model |
| --- | --- | --- |
| Newest 198 emails, trained on older ones | 27% | 89% |
| Senders the model has never seen | 24% | 59% (average of four runs, 54% to 69%) |
| 23 emails written by hand | 9 right | 19 right |

The percentages show how often the model agrees with the LLM's labels. A person has not checked them all, so they are not true accuracy. New senders are still the weak spot, and there were few personal, forum and spam emails to learn from.

The new model learned from private emails, so it is not in this repository. A fresh copy uses the first model until you train your own with the scripts in `backend/scripts` and `GmailClassifierML/train.py`.

## Tests

These need the setup without Docker.

```powershell
cd backend
npm test

cd ..\GmailClassifierML
venv\Scripts\python -m pytest
```

The tests use a temporary database and never contact Google.

## What I would do next

- Put it online
- Collect more real examples of the rare categories
- Move scans and campaigns to a job queue, so more than one server can share the work
