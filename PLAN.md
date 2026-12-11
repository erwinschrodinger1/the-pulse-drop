# the-pulse-drop — Rebuild Plan

Agreed 2026-12-10. Single release when all phases are done. Android only, Nepal first. English + Nepali at launch; any language addable later.

## Product

Users can be donors and requesters. Admin work happens in the Supabase dashboard for now (`profiles.is_admin`).

Core loop: request posted (pending) → admin approves → compatible, eligible donors nearby get push → donors accept → contacts revealed → requester confirms donation → credits.

### Requests

- Posted by KYC-verified users only. Fields: patient name, blood group, units, hospital name (free text), map pin (required), needed date, urgency, doctor requisition photo (required).
- Status: `pending → approved → fulfilled | expired | rejected | cancelled`. Only admins change `pending/approved/rejected`.
- Accepts up to `units` donors, then stops matching. A donor cancelling reopens a slot.
- Expires when the needed date passes and it is not fully accepted.

### Visibility

- Approved requests are visible to logged-in users: blood group, units, hospital, urgency, date, distance, patient name and the requisition photo.
- Only phone numbers are protected (spam): revealed to both sides after accept. KYC documents stay admin-only.
- Donor location is never exposed, only distance.
- After accept, both sides see name and phone (tap to call / WhatsApp). No chat.

### Matching

- Donor home location, set via map picker, with optional refresh from current location. No background tracking.
- Radius 5 → 10 → 15 → 20 → 30 km, widening one ring every 15 min (a `pg_cron` job checks every 5 min) until enough donors accept. PostGIS `ST_DWithin`.
- Notify only donors with compatible blood (red-cell table); exact group first at each step. Never notify the same donor twice.
- Eligibility: ≥3 months since last donation, age 18–60, weight ≥45 kg, not marked unavailable.

### Donation confirmation

- Requester marks each accepted donor **donated** or **no-show**.
- If the requester does not respond within 48h after the needed date, it auto-completes as donated (no penalty).
- Donated sets `last_donated_at`.

### Next donation date

- Donors can self-log donations made outside the app (date + optional slip photo).
- `last_donated_at` drives the next eligible date: countdown on Home, push reminder on the day.
- Self-logged: +30 credits, topped up to +100 when an admin verifies the slip.

### Donation events (blood drives)

- Any verified user creates one: banner image, title, organizer, venue + map pin, date/time, description, optional donor target. Live after admin approval.
- Donors RSVP ("I'm going"), get a push for new events within 30 km and a reminder the day before.
- Organizer scans the donor's ID card QR at the event → donation logged, +100.

### Donor ID card

- In Profile: photo, name, blood group, donor number, tier, QR (opaque donor id only). Shareable as an image.

### KYC

- ID front/back plus selfie, stored in a private bucket (owner and admin can read).
- `kyc_status` is writable by admins only. This fixes the current client-side self-verify.

### Credits

- Append-only `credit_events` ledger (user, reason, points, ref). The score is the sum of a user's events. Written only by DB triggers and functions.
- Points: logged donation +30 (at most one per 3 months), family confirms you donated +50, identity verified +50 (once), someone accepts a request through your share link +20, someone joins a drive you organise +10.
- Unlocks at launch: tiers (Bronze / Silver / Gold / Platinum), badges, city leaderboard. Rewards screen shows "partners coming soon". A `rewards` table for CSR partners comes later.

### Auth

- Email/password, email OTP, Google and Facebook OAuth, Cloudflare Turnstile captcha. Terms acceptance recorded at sign-up; users can delete their account.
- Phone collected in E.164 and checked during KYC.

## Tech

- Expo (Android), Expo Router, NativeWind, TypeScript, i18next.
- i18n: `en` + `ne` complete at launch. Adding a language = drop `locales/<code>.json` + one registry line; device locale auto-detected, missing keys fall back to `en`, a lint rule bans raw UI strings.
- Supabase only: Postgres + PostGIS, RLS on every table, Storage, Edge Functions, `pg_cron`.
- Push: database triggers and `pg_cron` jobs call `public.send_push`, which posts to the Expo Push API with `pg_net` (tokens in `push_tokens`). No Edge Function. FCM V1 credentials are uploaded to EAS. No Firebase Admin SDK in the repo.
- Map: MapLibre (`@maplibre/maplibre-react-native`), no API key.
- Worldwide-later: `country` column on profiles and requests, E.164 phones, no hardcoded Nepal logic.
- Repo:
  - `supabase/` holds migrations, functions and the seed (dev fixtures only).
  - Develop against the local stack, then `supabase db push`.
- Quality:
  - Husky + lint-staged run eslint, prettier and `tsc --noEmit`. The CI lint workflow stays.
  - pgTAP tests (`supabase test db`) cover RLS, matching, credits and the request lifecycle.

## Design

Full redesign, not a port.

- Health-app feel: safe, soft, real. Cool white background, navy text.
- Palette: pulse blue `#2F6FE8` for actions, periwinkle `#C3D7FF` for soft surfaces, blush for warmth, coral `#E0564B` only for blood groups and urgency, teal `#0E9F7E` only for verified/eligible. No green UI.
- Logo: the hand-drawn mark is used as-is; the wordmark is recoloured from green to navy `#16213E` to match.
- Hand-drawn ideation art (`.ideations/`, not in git) is reference for the feel, not shown in the UI. Motifs: soft blob shapes, one loose line around the donor photo on the ID card.
- Manrope for headings, Mukta for body and Devanagari.
- Light mode only for v1. Dark mode is postponed until the design is reworked (the earlier attempt is in git history).
- New onboarding illustrations.
- Tabs: **Home** (next donation, upcoming accepts/RSVPs, nearby needs) · **Requests** (map/list) · **Events** · **Profile** (ID card, credits, leaderboard).
- Take from the old `origin/ui`: typed `BloodType`/`BloodRequest` models, shared `AppHeader`.
- **An HTML mockup of the key screens gets approved before any RN UI code.**

## Phases

Each phase ends green on lint and tests, and is checked on a device.

0. Mockup artifact → approval. Clean skeleton on `rebuild`. Supabase CLI init.
1. Schema, RLS, auth.
2. Profile, KYC, eligibility.
3. Requests, verification, storage.
4. Matching, push.
5. Accept, contact reveal, completion.
6. Credits, tiers, leaderboard, donor ID card, self-logged donations.
   6b. Donation events: create, approve, RSVP, QR check-in.
7. Polish, full `ne` translation, Play Store release.

## Housekeeping

Done 2026-12-12:

- `rebuild` became `master`; every other local and remote branch was deleted.
- History was rewritten once to drop screenshots, `.claude/`, `graphify-out/` and a private deploy host. They are git-ignored now.
- The Firebase Admin key was never pushed and is git-ignored (`*-firebase-adminsdk-*.json`).

## Workflow

- Solo, open source. Small, meaningful commits on `master`; no PRs.
- Commit only at checkpoints the maintainer has verified.
