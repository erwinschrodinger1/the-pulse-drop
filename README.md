<div align="center">

# 🩸 the pulse drop

### _a drop of blood, a pulse of life_

<img src="assets/logo-main.png" width="220" alt="the pulse drop logo">

**When someone nearby needs blood, you'll know first.**

A free, non-profit Android app that connects people who need blood with verified donors close to them. Nepal first, in English and Nepali.

[Website](https://thepulsedrop.nirjalbhurtel.com.np) · [Privacy](https://thepulsedrop.nirjalbhurtel.com.np/privacy/) · [Terms](https://thepulsedrop.nirjalbhurtel.com.np/terms/)

</div>

---

## 📢 Why

People who need blood still rely on social media posts, personal networks and luck. the pulse drop gives them one trusted place: verified requests, alerts to compatible donors nearby, and phone numbers that stay private until someone agrees to help.

## ✨ Features

- **Verified requests.** Only people whose identity has been checked can post a request, and every request carries the doctor's requisition photo. Requests are reviewed before donors see them.
- **Alerts that widen.** Compatible, eligible donors are alerted in rings of 5 → 10 → 15 → 20 → 30 km until enough donors accept. No one is alerted twice.
- **Private by design.** A family and a donor see each other's name and phone only after the donor accepts. Donor locations are never shown, only distance.
- **Eligibility.** Blood group, age, weight and the 3-month gap since the last donation decide who can donate now.
- **Blood drives.** Find drives on a map, RSVP with a swipe and get a reminder the day before. Verified organisers can host their own.
- **Donations and impact.** Log donations, see lives helped, earn badges and donor levels.
- **Credits.** A thank-you for donating, verifying, and helping others give, exchangeable for health partner offers. Credits have no cash value.
- **Notification settings.** Choose the alert distance, blood groups and which updates and reminders you get.
- **Sign-in** with email and password, an emailed code, Google or Facebook, with a Cloudflare Turnstile bot check.
- **English and Nepali**, with adjustable text size.

## 📱 Screenshots

<p align="center">
  <img src="assets/ui/welcome.jpg" width="220" alt="Welcome">
  <img src="assets/ui/events.jpg" width="220" alt="Blood drives">
  <img src="assets/ui/event-detail.jpg" width="220" alt="Blood drive detail">
</p>
<p align="center">
  <img src="assets/ui/notifications.jpg" width="220" alt="Notification settings">
  <img src="assets/ui/credits.jpg" width="220" alt="Credits">
  <img src="assets/ui/verification.jpg" width="220" alt="Identity verification">
</p>

## 🛠 Tech stack

| Area      | Tools                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| App       | Expo SDK 54 (React Native 0.81, dev client), Expo Router, TypeScript, NativeWind               |
| Maps      | MapLibre                                                                                       |
| Languages | i18next with `locales/en.json` and `locales/ne.json`                                           |
| Backend   | Supabase: Postgres + PostGIS, row-level security on every table, Storage, Auth                 |
| Push      | Expo Push API, sent from Postgres with `pg_net`, scheduled with `pg_cron`. No separate server. |
| Quality   | ESLint, Prettier, `tsc`, pgTAP database tests, Husky + lint-staged, GitHub Actions             |
| Builds    | EAS Build and Submit                                                                           |

## 🚀 Getting started

### Requirements

- Node.js 22+
- Docker, for the local Supabase stack
- Android Studio with an emulator, or an Android phone with USB debugging

### Setup

```bash
git clone https://github.com/erwinschrodinger1/the-pulse-drop.git
cd the-pulse-drop
npm install
cp .env-example .env
```

Start the local backend. This applies the migrations and seeds dev accounts:

```bash
npm run db:start
npm run db:reset
```

Put the API URL and publishable key printed by `npx supabase status` into `.env`. The seed signs you in as `donor@pulsedrop.test` or `family@pulsedrop.test`, both with password `pulsedrop-dev`.

Build and run the dev client on a device or emulator:

```bash
npx expo run:android
```

> The project uses native modules (MapLibre, notifications), so it does not run in Expo Go.

### Environment

| Variable                               | What it is                                          |
| -------------------------------------- | --------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`             | Supabase API URL                                    |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key                            |
| `EXPO_PUBLIC_SHARE_URL`                | Base URL for shared request and drive links         |
| `EXPO_PUBLIC_TURNSTILE_SITE_KEY`       | Cloudflare Turnstile site key. Leave unset locally. |

EAS builds don't read `.env`. Set the same variables per environment with `eas env:push --environment production --path .env`.

## 📜 Scripts

| Command                  | What it does                                                 |
| ------------------------ | ------------------------------------------------------------ |
| `npm run lint`           | ESLint, Prettier check and locale key check                  |
| `npm run format`         | Fix lint and formatting                                      |
| `npm run typecheck`      | TypeScript check                                             |
| `npm run db:start`       | Start local Supabase                                         |
| `npm run db:reset`       | Recreate the local database from migrations and seed         |
| `npm run db:test`        | Run the pgTAP database tests                                 |
| `npm run db:types`       | Regenerate `lib/database.types.ts`                           |
| `npm run website:build`  | Build the static website into `website/dist`                 |
| `npm run website:deploy` | Build and upload the website (needs `DEPLOY_HOST=user@host`) |

## 🗂 Project structure

```
app/                Screens (Expo Router): (auth), (tabs), request/, event/, legal/ …
components/         Shared UI components
lib/                Supabase client, auth, data hooks, notifications
locales/            en.json and ne.json
constants/          Theme and palette
supabase/
  migrations/       Database schema, RLS, triggers and cron jobs
  tests/            pgTAP tests
  seed.sql          Local dev fixtures
  demo/             Demo data for the hosted project (labelled [Demo])
  templates/        Auth email templates
website/            Static site: home, privacy, terms, credits, account deletion
```

## 📦 Releasing

```bash
eas build -p android --profile preview      # internal APK for testing
eas build -p android --profile production   # Play Store app bundle
eas submit -p android --profile production --latest
```

Release builds must be built with EAS so they are always signed with the same upload key.

## 🤝 Contributing

Issues and pull requests are welcome, from code to Nepali translations to medical workflow advice.

1. Fork the repo and create a branch.
2. Make your change. Every UI string goes in both `locales/en.json` and `locales/ne.json`.
3. Run `npm run lint`, `npm run typecheck` and, for database changes, `npm run db:test`.
4. Open a pull request against `master`.

## 👥 Contributors

| Name               | Role                         |
| ------------------ | ---------------------------- |
| **Nirjal Bhurtel** | Founder, Designer, Developer |

## 📄 License

[MIT](LICENSE)

<div align="center">
  <br>
  <img src="assets/logo-main.png" width="140" alt="">
  <br>
  <sub>Blood donation through the pulse drop is always voluntary and unpaid.</sub>
</div>
