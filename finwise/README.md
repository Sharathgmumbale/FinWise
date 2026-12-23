# FinWise — Smart Financial Literacy & Budget Planner

A responsive, full-stack FinWise starter application using Express, SQLite and a vanilla JavaScript frontend. The brand palette is Midnight Navy `#0B1220`, Electric Blue `#2563EB`, Fresh Green `#22C55E`, Dark Slate `#172033`, White `#FFFFFF`, and Muted Grey `#94A3B8`.

## Features

- Responsive fintech landing page and authenticated workspace
- Account registration, login, logout and server-side sessions
- User-owned income and expense transactions (create, list, delete)
- Monthly category budgets
- Savings goals and progress updates
- Dashboard summaries and transaction CSV export
- Indian government schemes information directory with official links
- Financial literacy lesson cards
- Floating FinWise AI chat widget
  - Demo responses when no AI key is configured
  - Optional OpenAI API integration when `OPENAI_API_KEY` is configured
- Basic admin metrics endpoint, restricted to `ADMIN_EMAIL`

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
cp .env.example .env
```

Set a long random `SESSION_SECRET` in `.env`, then:

```bash
npm install
npm start
```

Open `http://localhost:3000`.

The SQLite database and session store are created automatically in `data/`.

## Optional AI setup

Add your API key to `.env`:

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

Restart the server. The key stays on the server and is never sent to the browser. Without a key, the chatbot clearly labels its responses as demo mode.

## Admin access

1. Register a normal user account using the email you want to make an administrator.
2. Set `ADMIN_EMAIL` in `.env` to that exact email address (lowercase recommended).
3. Restart the server and open **Admin overview** in the workspace.

This starter admin page shows aggregate usage metrics only. It does not yet include user-management or content-editing screens.

## Deployment

Deploy as a Node web service on a host that supports persistent disk storage.

- Build/install command: `npm install`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `SESSION_SECRET`, and optionally `OPENAI_API_KEY`, `OPENAI_MODEL`, `ADMIN_EMAIL`
- Mount persistent storage at the application's `data/` directory. SQLite database and sessions are stored there; without persistent storage, data may be lost on redeploy/restart depending on the host.
- Use HTTPS in production. The session cookie is configured as secure when `NODE_ENV=production`.

## Important limitations / project notes

- FinWise is a budgeting and financial-literacy tool. It does not connect to bank accounts or import transactions automatically.
- The six-month cash-flow graphic on the overview is explicitly an illustrative design element; the current-month totals, category totals, recent transactions, budgets and savings goals use the signed-in user's database records.
- Authentication is implemented with bcrypt password hashing and server-side sessions. This starter does not include email verification, password-reset email delivery, two-factor authentication, or a production-grade CSRF strategy; add these before public commercial use.
- Government scheme summaries are introductory and may become outdated. Users should verify current eligibility, benefits and terms through the official links.
- The AI assistant is educational, not regulated financial advice. AI mode requires an API key and may incur API charges.

## Main structure

```text
finwise/
  public/
    index.html
    styles.css
    app.js
  src/
    server.js
  data/              # created automatically; do not commit production data
  .env.example
  package.json
  README.md
```
