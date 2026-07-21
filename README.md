# onetwo — 大胃王 (replica)

Multiplayer animal-wheel game. This repo currently contains **accounts**: login,
register (with a chosen colour + animal avatar), password reset, and an editable
profile page.

## Stack
- **Front-end:** static HTML/CSS/JS — `index.html` (login/register/reset), `profile.html`.
- **Back-end:** Vercel serverless functions in `api/`.
- **Database:** Supabase Postgres. The `users` table is **created automatically** on
  the first API call — no manual SQL needed.

## Pages
| File | Purpose |
|------|---------|
| `index.html`   | Login / Register / Reset tabs, EN·中文 toggle |
| `profile.html` | Shown after login — avatar, balance, change colour/animal, logout |

## API
| Route | Method | Body |
|-------|--------|------|
| `/api/register`        | POST | `username, password, color, animal` |
| `/api/login`           | POST | `username, password` |
| `/api/reset-password`  | POST | `username, currentPassword, newPassword` |
| `/api/profile`         | GET  | — (Authorization: `Bearer <token>`) |
| `/api/profile`         | POST | `color, animal` (Authorization header) |

Login/register return a signed token; the front-end stores it in `localStorage`
and sends it as `Authorization: Bearer <token>`.

## Setup

1. **Create a Supabase project** (or reuse an existing one).
2. **Get the connection string:** Supabase dashboard → **Connect** → **Transaction
   pooler** (port `6543`). It looks like:
   ```
   postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
   ```
3. **Local dev:**
   ```bash
   npm install
   cp .env.example .env      # fill in DATABASE_URL and SESSION_SECRET
   npm run dev               # vercel dev  (http://localhost:3000)
   ```
4. **Deploy:** in Vercel → project **Settings → Environment Variables**, add
   `DATABASE_URL` and `SESSION_SECRET`, then every `git push` auto-deploys.

## Notes
- Passwords are hashed with scrypt.
- The first table creation happens lazily on the first request, so the very first
  API call after a cold DB may be slightly slower.
