# CampusFind

Campus lost-and-found management with potential matching, ownership verification, and a built-in campus assistant.

Built from the CampusFind system project proposal using **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase** (Auth, Firestore, Storage).

## Features

- User registration and login (student / staff; seed admin by email)
- Lost and found item reporting with optional photo upload
- Search and browse listings
- Rule-based potential match detection
- Optional AI-assisted match suggestions (Google Gemini or Claude when configured)
- Claim submission with ownership verification answers
- Administrator dashboard for approval and release
- In-app notifications
- Campus assistant chat (`/chat`) — built-in; no API key required

## Stack

| Layer | Technology |
| --- | --- |
| App | Next.js 15 App Router, TypeScript, Tailwind CSS |
| Auth / DB / files | Firebase Authentication, Cloud Firestore, Firebase Storage |
| Assistant | Built-in intent assistant (`src/lib/ai/campus-assistant.ts`); optional Gemini (free tier) or Claude via `/api/ai/*` |
| Validation | Zod |

## Setup

1. **Install dependencies**

```bash
npm install
```

2. **Create a Firebase project**

- Enable **Email/Password** authentication
- Create a **Cloud Firestore** database
- Enable **Storage**
- Copy web app config values into `.env.local`
- Generate a service account key for Admin SDK (Project settings → Service accounts)

3. **Configure environment**

```bash
cp .env.example .env.local
```

Fill in:

- `NEXT_PUBLIC_FIREBASE_*` from the Firebase web config
- `FIREBASE_ADMIN_*` (optional) from the service account JSON (`private_key` keep newlines as `\n`) — server chat session persistence and AI match ranking (`/api/ai/suggest-matches`)
- `GEMINI_API_KEY` (optional, free tier) or `ANTHROPIC_API_KEY` (optional, paid) — AI chat replies (incl. photo analysis) and AI match ranking; `/chat` works without it. `/api/ai/*` always requires a signed-in user and is rate-limited per user.

**Creating an admin:** registration only creates `student` / `staff` accounts. Register the account normally (usernames like `nerick69` are stored as `nerick69@campusfind.app`), then in the Firebase console open Firestore → `users/{uid}` and set `role` to `admin`.

4. **Deploy security rules**

```bash
firebase deploy --only firestore:rules,storage
```

Or paste `firestore.rules` and `storage.rules` in the Firebase console.

5. **Run locally**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Main routes

| Path | Purpose |
| --- | --- |
| `/` | Landing |
| `/login`, `/register` | Auth |
| `/dashboard` | User home |
| `/items/lost/new`, `/items/found/new` | Reports |
| `/search` | Browse / filter |
| `/items/[id]` | Detail, matches, claim |
| `/claims` | Claimant status |
| `/chat` | Campus assistant |
| `/notifications` | Alerts |
| `/admin` | Admin dashboard |

## Matching

1. **Rule-based** — category, color, location keywords, date window, description overlap (`src/lib/matching/rule-based.ts`)
2. **AI (optional)** — when an AI key is set, `POST /api/ai/suggest-matches` ranks candidates and stores `matches` with `source: "ai"`

Claims still require admin ownership verification before release.

## Campus assistant

`/chat` uses a built-in intent assistant (report, search, claim, verify, match, workflow). No AI key or Firebase Admin credentials are required for the chat UI. If `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` is set (pick with `AI_PROVIDER`), `POST /api/ai/chat` answers with that AI (sessions persist when Firebase Admin is configured) with local fallback.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Out of scope

Nationwide networks, shipping, facial recognition, automatic image identification, payments, and police database integrations.
