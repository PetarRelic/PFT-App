# Release: data export, privacy, production setup and the friends' test (milestone 8)

Milestone 8 of the [implementation plan](../plans/implementation-plan.md): the app is ready for real people. You can download all your data from Profile (NFR-05), the app tells you plainly what it stores and where, production is checked setting by setting against the free-tier limits, a backup exists outside the database, and then Petar and one friend use the app for a week. The milestone is done when that week ends with no blocking bug open.

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Prefixes: PRIV (privacy and export), PROD (production settings), BAK (backups), FT (friends' test), and DAT, UI and E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change. The decisions at the end need Petar's answer before coding starts.

Draft written 30 Nov 2026 by Claude. Approved by Petar on 30 Nov 2026, all 6 decisions as recommended.

## What milestone 8 does not do

- **No new features.** Only export, the privacy notice and release safety. New ideas from the friends' test go to the product spec's Later column unless they block use.
- **No paid plans.** Render and Neon stay on their free tiers (milestone 7, decision 3). This spec lists the limits and what happens when one is hit.
- **No lawyer.** The privacy notice and the disclaimer are written in plain words by Claude. A lawyer reviews both before the app is monetised or opened to the public (accounts spec, DISC). That stays Petar's task for later.
- **No import.** You can download your data but not upload it back into the app.
- **No keep-awake pinger.** The API still sleeps after 15 minutes without use and takes about a minute to wake (decision 4).

## Download my data (PRIV-01, NFR-05)

**PRIV-01 Export.** Given I am logged in, when I press "Download my data" in Profile, then my browser saves one file with everything the app stores about me.

- **PRIV-01a Where.** Profile has a card "Your data" above Delete account, with "Download my data" and one line: "One file with your profile, workouts, weights, meals and check-ins."
- **PRIV-01b File.** The file is JSON (decision 1), named `pft-export-2026-11-30.json` with today's date in Serbian time. It opens in any text editor and can be read by other programs. **\[ASSUMPTION\]**
- **PRIV-01c What is in it.** `formatVersion` (1), `exportedAt`, and one section per kind of data:
  - `account`: email, created at.
  - `profile`: every onboarding answer (body, goal, training, food, health), the accepted disclaimer version and time, plan date and plan start.
  - `targets`: today's calorie and macro targets for training and rest days, as Profile shows them.
  - `trainingSchedule`: moved training days and the follow-plan switch.
  - `ownExercises`: name and bodyweight flag.
  - `workouts`: date, session type, finished at, late and deload flags, and every exercise with its sets.
  - `dailyLogs`: date, weight, waist, steps.
  - `planChanges`: week, kind, kcal and step change, weight, accepted, answered at.
  - `foodEntries`: date, meal, kind, name in both languages, amount, kcal, protein, fat, carbs, fiber, eaten, allergen warning.
  - `myMeals`: name, meal types, ingredients (food id, food name and grams).
  - `mealTemplates`: training-day and rest-day templates with their entries.
- **PRIV-01d What is not in it.** The password hash, login sessions (refresh tokens), failed login counts and internal bookkeeping (which days a template filled) are left out: they are security data or not about me. Workouts still waiting on this phone to be sent (WRK-2) are not on the server yet, so they are not in the file. **\[ASSUMPTION\]**
- **PRIV-01e Only my data.** The file holds only the signed-in user's data. A test with two users checks that nothing from the other user appears (NFR-04).
- **PRIV-01f Nothing forgotten.** A test lists every database table that has a `user_id` column and fails when a table is neither exported nor named in PRIV-01d. So a table added later cannot be missed silently. **\[ASSUMPTION\]**
- **PRIV-01g Readable values.** Dates are `2026-11-30`, times are ISO 8601 with time zone, weights in kg and lengths in cm as numbers, choices as the same English names the API uses (for example `MODERATE`). Keys are English in both app languages.
- **PRIV-01h Errors.** While the file is being made the button says "Preparing…" and is disabled. Given it fails, the card says "Couldn't download. Try again" and nothing is saved. Given I am offline, the button says "Needs a connection" (PWA-5).
- **PRIV-01i Speed.** For one year of daily use (about 365 log days, 200 workouts, 2,000 food entries) the file is ready in under 2 s with the API awake. **\[ASSUMPTION\]**

**API.** **\[ASSUMPTION\]**

- **DAT-11** `GET /api/me/export` answers `200` with `Content-Type: application/json` and `Content-Disposition: attachment; filename="pft-export-<date>.json"`, and `Cache-Control: no-store` so no proxy or browser cache keeps a copy. It needs a valid access token like every other `/api/me` call; no password is asked again. The service worker never caches it (PWA-3).
- The use case reads through the existing stores (accounts, answers, gym, progress, meals). A new read-only `UserDataExport` use case in `application` builds the export; the REST adapter only turns it into JSON.

## Privacy notice (PRIV-02, PRIV-03)

- **PRIV-02a Page.** A page "Privacy" in Serbian and English says, in plain words: what the app stores (the PRIV-01c list), why (to work out your plan and show your progress), where (database at Neon and API at Render, both in Frankfurt, EU), who sees it (only you; Petar as the app's owner can reach the database to fix problems), how long (until you delete your account, then gone at once; backups for up to 90 days, BAK-3), your rights (download and delete, both in Profile; anything else by email to the owner), and that there are no ads, analytics or trackers. **\[ASSUMPTION: the contact is an email address Petar gives\]**
- **PRIV-02b Links.** The sign-up screen says "By signing up you accept the privacy notice" with a link, Profile's "Your data" card links to it, and it opens without logging in at `/privacy`.
- **PRIV-02c Version.** The page shows "Last updated" with a date. Changing it later does not ask existing users to accept again in v1. **\[ASSUMPTION\]**
- **PRIV-03 No trackers.** The web app loads scripts, styles, fonts and images only from its own address. A Content Security Policy header (PROD-6) makes the browser refuse anything else, and an end-to-end test checks that a page load makes no request to another host.

## Production settings (PROD)

Claude checks each item in the repository and lists what Petar must check in the Render and Neon dashboards, in `notes/m8-production-check.md`, with where to click. Each item ends as "OK", "fixed" (with the change) or "Petar to change".

- **PROD-1 Secrets.** `JWT_SECRET` is set by Render (at least 32 bytes, AUT-7); `DATABASE_URL`, user and password are set in Render only, never in the repository; a search of the repository and its history finds no secret.
- **PROD-2 Database connection.** The Neon URL uses `sslmode=require`. The connection pool keeps no idle connections (`minimum-idle: 0`, idle timeout 5 minutes), so Neon can go to sleep while the API is idle and the 100 compute hours last. **\[ASSUMPTION\]**
- **PROD-3 Neon compute size.** The compute is fixed at 0.25 CU (no autoscaling up to 2 CU), so 100 CU-hours give about 400 awake hours a month. Expected use for two people is well under 100 awake hours. Petar checks this in Neon.
- **PROD-4 Origins and cookies.** `WEB_ALLOWED_ORIGINS` is exactly the web address; the refresh cookie is HttpOnly, Secure, SameSite=Strict (already, AUT-2); HTTP is redirected to HTTPS by Render.
- **PROD-5 Error answers.** API errors never show stack traces, SQL or class names (checked by a test on a forced server error).
- **PROD-6 Security headers.** The static site sends `Content-Security-Policy` (own origin only), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Permissions-Policy` (no camera, microphone, location) and `X-Frame-Options: DENY`, set in `render.yaml`. An end-to-end test reads them from the built site served locally. **\[ASSUMPTION\]**
- **PROD-7 Limits and what happens.** The check lists today's free-tier limits and the effect of hitting each, re-checked on 30 Nov 2026:
  - Render: 750 instance hours a month per workspace (the API alone needs at most about 744); sleep after 15 minutes, about 1 minute to wake; Render may restart a free service at any time; only the last two deploys can be rolled back.
  - Neon: 1 GB storage (writes fail when full, data stays), 100 CU-hours a month (database stops until next month when used up), 5 GB data transfer a month, 6 hours of history for restore.
  - Expected size for two people for a year is far under 1 GB. The check says how to see usage in each dashboard.
- **PROD-8 Logs.** API logs show errors with a time and request path, never passwords, tokens, emails or health answers. Petar reads them in Render's Logs tab.

## Backups (BAK)

Neon keeps only 6 hours of history on the free plan. A bad deploy or mistake noticed the next morning could not be undone. So the app gets a backup outside Neon (decision 2).

- **BAK-1 Weekly backup.** A GitHub Actions workflow runs every Monday at 03:00 Serbian time and on demand. It makes a full database dump (`pg_dump`), encrypts it with a passphrase, and keeps it as a private workflow artifact for 90 days. **\[ASSUMPTION\]**
- **BAK-2 Secrets.** The database URL and the passphrase are GitHub repository secrets that Petar adds once. The passphrase is also kept by Petar in his password manager; without it the backup cannot be read.
- **BAK-3 Retention.** Backups older than 90 days are deleted by GitHub automatically. The privacy notice says a deleted account can stay in backups for up to 90 days.
- **BAK-4 Restore drill.** Once, before the friends' test, Claude and Petar restore the latest backup into the local Docker database and check row counts against production. The steps go into `README.md` under "Restore a backup".
- **BAK-5 Before a risky deploy.** Before a deploy that changes the database (a new migration), Petar runs the backup by hand. The README's deploy steps say so.

## Friends' test (FT)

- **FT-1 Who and how long.** Petar and one friend use the live app for 7 days in a row, each on their own phone, installed to the home screen. **\[ASSUMPTION: start after milestone 8 is deployed\]**
- **FT-2 What they do.** Each signs up and finishes onboarding, logs at least 3 workouts, weight on at least 5 days, food on at least 4 days, does one weekly check-in if it comes, downloads their data once, and uses the app once without a connection.
- **FT-3 Reporting.** When something is wrong or confusing, they tell Petar (a message with a screenshot is enough); Petar posts it in this thread. Claude keeps the list in `notes/m8-friends-test.md` with a severity: **blocking** (can't log, wrong numbers, data lost, can't log in), **annoying** (works but hard or slow), **idea** (goes to Later).
- **FT-4 Fixing.** Blocking bugs are fixed with a test first and deployed during the week. The 7 days do not restart for a fix unless data was lost.
- **FT-5 Done.** The week ends with no blocking bug open. Annoying items get a plan (fix now or in v1.1). Petar signs off; then v1 is released.

## UI and end-to-end tests

- **UI-1** Profile shows "Your data" with the download button and the privacy link; the button states follow PRIV-01h.
- **UI-2** `/privacy` opens without login, in the chosen language, with a way back.
- **UI-3** Every new text has Serbian and English (NFR-10).
- **E2E-16** Sign up, log a weight, a workout and a meal, download my data: the saved file is valid JSON and holds those three things and my email.
- **E2E-17** `/privacy` is linked from sign-up and Profile, and passes the axe accessibility check (A11Y).
- **E2E-18** Loading Today and Profile makes no request to any other host (PRIV-03), and the built site sends the PROD-6 headers.

## Decisions for Petar

1. **Export format.** Recommended: **one JSON file**. It holds everything in one place, is the format privacy law expects ("structured and machine-readable"), and is easy to test. The other way is a ZIP with one CSV per kind of data (weights, workouts, meals), which opens in Excel but splits workouts' sets awkwardly and is more code. A CSV of weights alone could be added later if you want a spreadsheet.
2. **Backups.** Recommended: **a weekly encrypted backup by GitHub Actions** (BAK-1 to BAK-5). Neon's free plan can only go back 6 hours, so without it a mistake found the next day is permanent. Cost: you add two secrets in GitHub once and keep one passphrase. The other way is to rely on Neon's 6 hours and people's own exports, which is simpler but risky once a friend's data is in it.
3. **Privacy notice.** Recommended: **a short page in the app now** (PRIV-02), because a friend's health data is personal data and the notice tells them what they agree to. A lawyer reviews it later, before money or a public launch.
4. **No keep-awake pinger.** Recommended: **accept the 1-minute wake-up**. A service that pings the API every few minutes would keep Render awake but would also keep the database awake around the clock, which uses up Neon's 100 hours in about 17 days and then stops the database until the next month.
5. **Security headers and Content Security Policy** (PROD-6). Recommended: **add them now**. They are a few lines in `render.yaml`, cost nothing, and make "no trackers" something the browser enforces, not only a promise.
6. **How the friend reports problems.** Recommended: **they message you and you paste it here** (FT-3). An in-app "report a problem" form is more code and would send their text somewhere, which the privacy notice would then have to cover.
