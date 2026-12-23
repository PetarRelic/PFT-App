# HOME and polish: Today screen, PWA, motion, accessibility, performance (milestone 7)

Milestone 7 of the [implementation plan](../plans/implementation-plan.md): the Today screen becomes the one place that says what to do now (HOME-01), the app installs to the home screen and opens offline (NFR-01, NFR-03), it moves with purpose (NFR-11), it passes WCAG 2.2 AA checks (NFR-06), and it loads fast on a phone (NFR-02). The milestone is done when Lighthouse scores 90 or more on a phone, the accessibility checks pass, and the five screens match the [approved mock-ups](https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F).

Each criterion has its story ID plus a letter (for example `HOME-01a`), and every one gets a test with that ID before the code is written. New criteria use the prefixes PWA (install and offline), MOT (motion), A11Y (accessibility), PERF (performance), LOOK (match the mock-ups), POL (small fixes), DAT, UI and E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 30 Nov 2026 by Claude. Approved by Petar on 30 Nov 2026, all 7 decisions as proposed.

## What milestone 7 does not do

- **No new features** beyond the Today screen. Everything else is polish of what milestones 3 to 6 built.
- **No push notifications** (product spec: none in v1). Reminders stay cards inside the app.
- **No app-store apps.** The PWA is the phone app for v1; Android and iOS apps come later.
- **Render's free tier sleeps.** After about 15 minutes without traffic the API takes 30 to 60 seconds to wake. That wait is outside NFR-02, which is measured with the API awake (decision 4).
- **Release work** (backups, monitoring, the privacy page, a lawyer's review of the disclaimer) is milestone 8.

## Today screen (HOME-01)

**HOME-01 Today overview.** Given I am logged in, when I open the app, then I see today's workout (or rest day), today's meals with eaten versus target, and a quick weight entry. The layout follows the mock-up "Today": date line, calories ring, workout card, meals list, weight entry, then the tab bar.

- **HOME-01a Date line.** Above the title "Today" I see the weekday and date in my language and the plan week, for example "Monday 30 Nov · Week 3". The week number is the same as on the Plan tab (GYM-01g, counted from the plan start). Given I don't follow the app's plan (GYM-07g), the week part is left out.
- **HOME-01b Calories ring.** A ring shows the share of today's calorie target already eaten (entries marked eaten, MEAL-6), with "kcal left" in the middle: today's target minus eaten, never below 0. Today's target is the training-day or rest-day target for today (GYM-02g). Given I ate more than the target, the ring is full and the middle shows "N kcal over" in the warning colour.
- **HOME-01c Macro bars.** Next to the ring, three bars show eaten against today's target for protein, fat and carbs in grams, in the macro colours. A bar stops at full; the numbers still show the real amount.
- **HOME-01d Workout card.** The card from milestone 4 (GYM-02) stays, with three additions from the mock-up: the eyebrow says "Training day · 2 of 4" (this session's place among the week's planned sessions), the line under the session name says "6 exercises · about 55 min" (the session length chosen in onboarding, PRF-03), and a badge names the first exercise whose suggestion is to add weight, for example "+2.5 kg on bench press" (PRG, suggestion `ADD_WEIGHT`, difference to the last top set). No badge when no exercise adds weight. **\[ASSUMPTION\]** *(Replaced on 23 Dec 2026 by ORG-4, the exercises open on request: [redesign.md](redesign.md).)*
- **HOME-01e Meals list.** One row per meal slot of the day (MEAL slots: breakfast, lunch, dinner, snacks as set up in milestone 6). Each row shows the slot, its state ("eaten", "planned" or "not planned yet"), the meal names, and its kcal. A slot with nothing in it shows "Pick from N kcal left" and a "Pick" link that opens Meals on that slot's suggestions. The card heading has "Add meal", which opens Meals on today. This replaces the summary card from milestone 6 (meals UI-9).
- **HOME-01f Quick weight entry.** A row "Morning weight" with a number field in kg and Save. The field starts with today's weight when logged, otherwise empty with my latest weight as placeholder. Saving uses the same rules and errors as PROG-01 (35 to 300 kg, 0.1 steps) and keeps today's waist, steps and sleep (LOG-6 in [sleep-log.md](sleep-log.md)). After saving, the row says "Saved" in a polite live region. A "Steps, waist and sleep" link opens the full log form from milestone 5. *(Replaced on 23 Dec 2026 by ORG-1, the morning card and the sleep and weight line: [redesign.md](redesign.md).)*
- **HOME-01g Other cards.** Below the weight row come, only when they apply: the weekly check-in card (PROG-04), unsent or unfinished workouts kept on this phone (WRK-3 to WRK-5), and the waist reminder (PROG-05b). *(Replaced on 23 Dec 2026 by ORG-1d, the order of the cards, and ORG-9, the check-in and waist rows: [redesign.md](redesign.md).)*
- **HOME-01h Targets move to Profile.** The targets card (calorie target, macros for training and rest days, goal date, weekly loss, flags) moves from Today to the top of Profile as "Your targets", because the ring now shows today's number (decision 1). **\[ASSUMPTION\]**
- **HOME-01i Independent loading.** Each card loads on its own. While it loads it shows a skeleton of its own size, so nothing jumps when data arrives. Given one request fails, that card shows "Couldn't load. Try again" with a retry button, and the other cards still work.
- **HOME-01j Rest and own-workout days.** On a rest day the workout card says "Rest day" and names the next session (as now). When the plan is off, it shows my own workouts for today and "Log a workout" (GYM-07g).

**API for Today.** **\[ASSUMPTION\]**

- **DAT-1** `GET /api/gym/today` gains `weekNumber` (missing when the plan is off), `sessionOfWeek` and `sessionsInWeek` (missing on rest and cardio days), and `sessionMinutes` (from the profile). No new endpoint: Today makes its requests in parallel, and PERF-3 checks the result is fast enough. A single "today overview" endpoint is added only if PERF-3 fails.

## Navigation and layout (LOOK)

- **LOOK-1 Tab bar.** The five tabs (Today, Plan, Meals, Progress, Profile) move from the pill row at the top to a bar fixed at the bottom of the screen, each with an icon and a label, as in the mock-up. The current tab has the accent icon and `aria-current="page"`. The bar respects the phone's safe area (home indicator). On wide screens it stays at the bottom of the centred column. **\[ASSUMPTION: the tab keeps the name "Plan", the mock-up says "Train"\]** *(Replaced on 23 Dec 2026 by ORG-7a, there are four tabs and Profile opens from an icon: [redesign.md](redesign.md).)*
- **LOOK-2 Header.** The big "PFT / tagline" header goes. Each screen starts with its own eyebrow and title; the language and theme switches sit in the top right corner of every screen, as on the mock-up. *(Replaced on 23 Dec 2026 by ORG-5f, the language and theme switches are on login and the questionnaire only: [redesign.md](redesign.md).)*
- **LOOK-3 Screens match the mock-ups.** Before coding the look, Claude puts each of the five mock-up screens (onboarding goal and pace, Today, workout logging, meals with dinner suggestions, progress) next to a screenshot of the app at 390 px in light and dark, lists the differences in `notes/m7-look-gaps.md`, and fixes them. Differences that change behaviour (not only colour, type, spacing or order) go to Petar first. At the end Petar gets the side-by-side screenshots to sign off.
- **LOOK-4 Icons.** Icons are inline SVG line icons in one stroke style (as in the mock-up), never emoji. The check mark "✓" on logged workouts becomes an icon.

## Install and offline (PWA, NFR-01, NFR-03)

- **PWA-1 Manifest.** The app has a web manifest: name "PFT – Personal Fitness Trainer", short name "PFT", start URL `/`, display `standalone`, portrait, background and theme colour from the light tokens, and icons at 192 and 512 px plus a maskable 512 px icon made from the current favicon mark. `index.html` links it, with an Apple touch icon and the theme colour for light and dark.
- **PWA-2 Install.** Given the browser offers installation (Chrome and Edge on Android and desktop), then Profile shows "Install the app" and pressing it opens the browser's install prompt. Given iPhone Safari, Profile shows a short how-to (Share, then Add to Home Screen). Given the app already runs installed, neither shows.
- **PWA-3 Service worker.** A service worker caches the app shell (HTML, built scripts and styles, fonts, icons) when it installs, so the app opens without a network. It never caches `/api` responses or the auth cookie. It is written by hand with a small Vite build step that lists the built files, not with a plugin (decision 5). **\[ASSUMPTION\]**
- **PWA-4 Updates.** Given a new version was deployed, when the app finds it, then a bar says "New version ready" with "Reload". It never reloads by itself, so a workout in progress is not lost.
- **PWA-5 Offline start (from milestone 4, decision 4).** Given I used the app signed in on this phone, when I open it with no network, then I see Today from the last copy saved on this phone (today's plan, targets, meals and weight, marked "Offline, showing data from 08:14") and I can start and log today's planned workout. It is kept on the phone and sent when the connection and session come back (WRK-4). Weight, meals and settings can't be changed offline; their buttons say "Needs a connection". **\[ASSUMPTION\]**
- **PWA-6 What is kept on the phone.** The last Today data is kept in the existing IndexedDB store, under the signed-in email (as workouts are, WRK-2). Logging out or deleting the account removes it. Only the last copy is kept, and only for today's date; a copy from an earlier day shows the plan for that day as "last seen", never as today.
- **PWA-7 Back online.** When the network comes back the app restores the session (refresh cookie, AUT-4). Given the session has expired, it shows login and keeps unsent workouts, which go out after login (WRK-4).

## Motion (MOT, NFR-11)

- **MOT-1 Purpose only.** Motion explains a change: a screen or sheet arriving, a value filling, a press. Durations come from new design tokens: 120 ms (press), 200 ms (enter, tab change), 600 ms (ring and bars filling), with one ease-out curve. CSS only, no animation library. **\[ASSUMPTION\]**
- **MOT-2 Where.** Tab change: the new screen fades and rises 8 px. Cards on Today enter with a 40 ms stagger, only on the first load. Ring and macro bars fill from 0 on first load and move to new values after a save. Sheets (meals, food search) slide up and fade the backdrop. Buttons scale to 97% while pressed. Saved sets in a workout get a short tick.
- **MOT-3 Reduced motion.** Given my phone asks for reduced motion (`prefers-reduced-motion: reduce`), then nothing moves or scales; values and screens change at once.
- **MOT-4 No layout shift.** Motion uses only `transform`, `opacity` and the ring's stroke, so it never moves other content (counts toward PERF-2's layout shift limit).

## Accessibility (A11Y, NFR-06)

- **A11Y-1 Automated checks.** Every screen and open sheet (sign-up, login, each onboarding step, Today, Plan, Workout, Meals with a sheet open, Progress, Profile) passes axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules and no violations, in light and dark at 390 px and 1280 px. These run in the Playwright journeys.
- **A11Y-2 Contrast.** A unit test checks every text and background pair of the design tokens in both themes: normal text 4.5:1, large text and icons 3:1, focus rings 3:1 against what is next to them. A failing pair gets a darker or lighter shade in `design/tokens.json`, kept as close to the mock-up as it can be.
- **A11Y-3 Keyboard.** Every action works with the keyboard alone, in a logical order, with a visible focus ring (2 px accent outline, 2 px offset). A Playwright test does the morning routine by keyboard: log weight on Today, open Meals, mark a meal eaten, start the workout and log one set.
- **A11Y-4 Focus.** Changing tab moves focus to the screen's title. Opening a sheet moves focus into it and keeps it there; Escape or Close returns focus to the button that opened it. A skip link "Skip to content" is the first thing on each page.
- **A11Y-5 Announcements.** Saves, errors and "kcal left" changes after a save are announced through a polite live region. Errors on fields stay tied to their fields (as in onboarding).
- **A11Y-6 Zoom and size.** The app works at 200% text zoom and at 320 px width without losing content or scrolling sideways. Touch targets are at least 44 by 44 px (already a rule from milestone 3). Date fields, and the Meal field next to one, do not use the iPhone's native look, which ignores our width and height. *(Replaced on 23 Dec 2026 by ORG-11a, targets of 48 px: [redesign.md](redesign.md).)*
- **A11Y-7 Charts and the ring.** The weight chart and the calories ring have a text alternative with the same numbers (for example "1,240 of 2,480 kcal eaten, 1,240 left").
- **A11Y-8 Language.** The page `lang` follows the chosen language (`sr-Latn` or `en`), so screen readers read Serbian as Serbian.
- **A11Y-9 Nothing hides under the step bar (WCAG 2.4.11, 2.5.8).** The Workout screen's bar with Skip and Next exercise / Finish stays at the thumb (LOOK-3), but it never covers the exercise: the screen above the bar scrolls on its own, so no button shows only a sliver under the bar and a control that gets keyboard focus is always fully visible above it. Found 2026-12-12 when axe flagged the third exercise step as partly covered (19.5 px visible) on a Saturday. **\[ASSUMPTION\]**

## Performance (PERF, NFR-02)

- **PERF-1 Lighthouse.** Lighthouse in mobile mode (its standard phone, slow 4G and 4x slower CPU) scores 90 or more for Performance, Accessibility and Best Practices on the login page and on Today signed in, run against the production build with a local API and database. It runs in CI after the Playwright journeys and fails the build under 90 (decision 3). SEO is not scored: the app is behind a login. **\[ASSUMPTION\]**
- **PERF-2 Core Web Vitals.** In the same runs: Largest Contentful Paint under 2.5 s, Total Blocking Time under 200 ms, Cumulative Layout Shift under 0.1.
- **PERF-3 Today in 2 seconds.** A Playwright test opens Today signed in, on a throttled 4G connection (9 Mbps down, 150 ms round trip) and 4x slower CPU, with the API awake and the app's files cached by the service worker. The calories ring, workout card and meals list show real data within 2 s of opening.
- **PERF-4 Smaller start.** Only the login screen and Today load at start. Plan, Meals, Progress, Profile, the Workout screen and the questionnaire load when first opened, and start loading in the background once Today is shown. The start bundle stays under 170 KB of compressed JavaScript; a build check fails over that. Measured: 137 KB before this milestone, 122 KB with the screens loaded lazily. Code shared by the start and the lazy screens is built into one file, so a phone on slow 4G makes three script requests at start instead of a dozen.
- **PERF-5 Fonts.** Inter and Space Grotesk ship only the Latin and Latin Extended subsets (Serbian Latin needs č, ć, š, ž, đ), the two used for Today's first view are preloaded, and text shows at once in a fallback font while they load.
- **PERF-6 API speed.** Each Today request answers in under 300 ms at the 95th percentile with a warm API and 1 year of data for one user. An API test seeds that data and times 100 calls of each endpoint Today uses. **\[ASSUMPTION\]**
- **PERF-7 Waking server.** Given the API is waking up (no answer for 3 s), Today shows "Waking the server, this can take up to a minute" instead of only skeletons (decision 4).

## Small fixes (POL)

- **POL-1 Under-floor warning too early.** Milestone 6 shows the "below the safe minimum" warning (`UNDER_FLOOR`) as soon as one meal is planned. It now shows only when every meal slot of the day has at least one entry, or when the day has passed. Before that the day shows `ROOM_LEFT` with kcal left. **\[ASSUMPTION\]**

## End-to-end tests

- **E2E-12 Today.** Sign up, finish onboarding, plan breakfast and mark it eaten, log today's weight from Today: the ring, bars and meals list show the eaten breakfast, and the weight row says Saved. At 390 and 1280 px. The test passes on any weekday: it moves the training days so today is one of them, and expects the "Training day · N of 3" that today's place in the Monday-first week gives (for example 3 of 3 on a Saturday).
- **E2E-13 Install and offline.** Load the app signed in, go offline, reload: Today shows the offline copy, a workout can be started and a set logged; go online: the workout is sent.
- **E2E-14 Accessibility.** A11Y-1 axe checks on every screen in light and dark, the A11Y-3 keyboard routine, and A11Y-9: Tab through the Workout screen at 390 px and each focused control is fully above the step bar.
- **E2E-15 Speed.** PERF-3, then Lighthouse (PERF-1, PERF-2).

## Decisions for Petar

1. **Targets card moves to Profile (HOME-01h).** The ring shows today's calories, so the full targets card moves to the top of Profile. Alternative: keep it at the bottom of Today.
2. **Offline start is in this milestone (PWA-5).** Milestone 4 promised it with the PWA. It shows the last copy of Today and lets you log today's workout; everything else needs a connection. Alternative: install only, offline start later.
3. **Lighthouse runs in CI (PERF-1).** Every push fails under 90, which keeps the score from slipping. Alternative: a script you run by hand before a release.
4. **The free tier's wake-up is outside the 2 s goal (PERF-7).** The app says the server is waking instead. Alternative: a paid Render plan (about 7 USD a month) that never sleeps, when friends start using it.
5. **Hand-written service worker (PWA-3).** About 80 lines we own and test, instead of a plugin that has to keep up with Vite 8. Alternative: vite-plugin-pwa (Workbox).
6. **Under-floor warning only when the day is complete (POL-1).** Alternative: keep it as now.
7. **Bottom tab bar with icons and the tab name "Plan" (LOOK-1).** As in the mock-up, keeping "Plan" over "Train" because the app already uses it. Alternative: rename it "Train".
