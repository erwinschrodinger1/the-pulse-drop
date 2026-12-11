# Agent rules

## Never run Expo commands

Do not run `expo` / `npx expo` commands (`start`, `run:android`, `run:ios`, `prebuild`, `export`, `install`, `doctor`, …). The maintainer runs the dev server and native builds on their own device and terminal.

When a change needs one (a new native dependency, a rebuild, a cache clear), stop and tell the user the exact command to run, e.g. `npx expo run:android`. To add a package, edit `package.json` with the version `npx expo install` would pick and ask the user to install it.

Typecheck, lint, locale checks and Supabase commands (`npm run typecheck`, `npm run lint`, `npx supabase ...`) are fine.
