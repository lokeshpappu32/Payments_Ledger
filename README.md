# DeepAI Automation Technologies — Payments Ledger

A production-style proof-of-concept for tracking money owed by client companies and
collecting it through **secure, single-use payment links** delivered by email —
with token verification + OTP confirmation to reduce the risk of the link being
copied, replayed, or abused by a spoofed sender.

```
app/
├── backend/     Flask + SQLAlchemy (SQLite) API
├── frontend/    React + Tailwind admin dashboard + public payment page
└── render.yaml  One-click Render Blueprint for both services
```

## What it does

- Admin logs in and maintains a list of companies (name, email, contact, address).
- Admin adds monthly charges ("invoices") per company for goods/services supplied.
- Admin sends a **payment request email** — either one at a time or in bulk — to
  every company with money outstanding.
- Each email contains a unique payment link. Opening it:
  1. The server re-derives an HMAC-SHA256 token from data only it holds and
     compares it to the link — a leaked database row alone can't be used to mint
     a new working link.
  2. A 6-digit one-time passcode (OTP) is generated, hashed (SHA-256, never stored
     in plaintext), and emailed separately.
  3. The recipient enters the OTP; only after it's verified does the (demo) payment
     screen unlock.
  4. Clicking "Pay" marks the invoice paid, invalidates the link, and emails a
     confirmation.
- Every company detail page shows a month-by-month bar chart of what they've paid.

The payment gateway step is a **dummy/demo screen** — there's no real card or UPI
processor wired in. Swap `handlePay()` in `frontend/src/pages/public/PayLink.jsx`
and the `/api/public/payment/<token>/pay` route in the backend for a real gateway
(Razorpay, PayU, Stripe, etc.) when you're ready to go live.

## Security notes (read before deploying for real use)

- **Change every secret.** `SECRET_KEY`, `JWT_SECRET_KEY`, and especially
  `TOKEN_SIGNING_SECRET` must be long random values, different from each other,
  and never committed to git. Render's blueprint auto-generates these for you.
- **Gmail App Password, not your real password.** Enable 2-Step Verification on
  the sending Gmail account, then create an App Password at
  https://myaccount.google.com/apppasswords. Gmail's free SMTP has sending limits
  (~500/day) — fine for a POC, not for high-volume production billing.
- **SQLite is a POC choice.** It's fine for a demo or low-traffic internal tool.
  For real concurrent load, migrate to Postgres (Render offers managed Postgres;
  swapping `DATABASE_URL` is close to a drop-in change since the code uses
  SQLAlchemy).
- **Anti-spoofing is about you, not just recipients.** The token/OTP flow protects
  against link tampering and replay. It does **not** stop someone from registering
  a lookalike domain and emailing your customers directly — that's a DNS/brand
  protection problem (SPF/DKIM/DMARC on your own sending domain, and customer
  education, help here). Consider moving off a free Gmail address to a domain you
  control with DMARC configured before real-world use.
- Rate limiting is enabled on login and on the OTP endpoints; the OTP is capped at
  a limited number of incorrect attempts and expires after a short window.

## Local development

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then edit .env with real values
python seed.py                  # creates the first admin login
python run.py                   # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env            # points at your local backend by default
npm run dev                     # http://localhost:5173
```

Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set in `backend/.env`.

## Deploying to Render

**Option A — Blueprint (recommended):** push this repo to GitHub, then in Render
choose **New → Blueprint** and point it at the repo. `render.yaml` provisions both
services automatically: a Python web service for the API and a static site for the
React build. You'll be prompted for the `sync: false` secrets (admin credentials,
Gmail sender/app password, CORS origin, frontend URL).

**Option B — Manual, two services:**

1. **Backend** — New Web Service → root directory `backend` → build command
   `pip install -r requirements.txt` → start command
   `gunicorn run:app --bind 0.0.0.0:$PORT`. Add the environment variables listed in
   `backend/.env.example`. Render's free filesystem is ephemeral, so if you need
   the SQLite file to survive deploys, attach a Render Disk (e.g. mounted at
   `/var/data`) and set `DATABASE_URL=sqlite:////var/data/app.db`. Then run
   `python seed.py` once from the Render Shell to create your admin login.
2. **Frontend** — New Static Site → root directory `frontend` → build command
   `npm install && npm run build` → publish directory `dist`. Set
   `VITE_API_BASE_URL` to your backend service's URL. Add a rewrite rule
   `/* → /index.html` so React Router's client-side routes work.
3. Set `FRONTEND_BASE_URL` on the backend to your deployed frontend URL (this is
   what gets embedded in outgoing payment-link emails) and `CORS_ORIGINS` to the
   same value.

## Environment variables reference

See `backend/.env.example` and `frontend/.env.example` for the full list with
inline comments.
