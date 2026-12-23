# Rest timer and exercise how-to (milestone 10)

Between sets I never know how long I have rested, and for an exercise I have not done before I don't know how it should look. This milestone adds a **rest timer** that starts by itself when I tick a set done, and a **How to** sheet for every exercise: 3 to 5 short cues in Serbian and English, the muscles it works, and free licensed pictures where we have cleared ones.

It copies rules TMR-1 to TMR-8, HOW-1 to HOW-4 and MED-1 to MED-7 from the v1.1 plan (`docs/plans/v1.1-feature-plan.md`, approved 1 Dec 2026, decisions 2 and 3) and adjusts them to what is on `main` now (commit 25e9ce8, milestone 9). It follows the approved mock-ups "Workout with rest timer" and "How to" (light and dark) and the approved picture list `docs/notes/v1.1-g1-media-list.md` (G1-1).

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Prefixes: **TMR** (rest timer), **HOW** (how-to), **MED** (media), and UI, E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change. The decisions at the end need Petar's answer before coding starts.

Draft written 21 Dec 2026 by Claude. Approved by Petar on 21 Dec 2026, decisions 1 to 3 as recommended.

## What changed since the v1.1 plan

- **Order.** Built after M9. M13 AI food logging waits for the Console setup, so M10 goes now and takes no paid service.
- **No migration.** Everything the timer remembers (changed rest times, sound and screen settings) stays on the phone, like the language, theme and dinner card time. Cues and pictures are files in the repo. **M10 takes no migration number**; V8 stays with M13, V9 with M11.
- **Gym only.** The catalogue on `main` has the 56 gym exercises. The 26 kettlebell exercises come with M11, so their cues, pictures and the 60 s kettlebell rest (TMR-1) are written in M11 with the same checks.
- **Sources page instead of an Attributions screen.** M12 built the **Sources and licences** page (SRC-1 to SRC-3). Picture credits become a new section on it (MED-4), so there is one place for all credits.
- **Pictures only, no videos.** Petar won't record videos (decision 2, 1 Dec 2026), and no cleared video was found. The video half of MED-3 is left out until a video exists. **\[ASSUMPTION\]**
- **Rest time from the plan.** Each planned exercise already carries its rest range (EXP-3, `restMinSeconds` to `restMaxSeconds`). TMR-1 uses its bottom, so the plan and the timer can never disagree.
- **Muscles from the API.** The How to sheet shows main and secondary muscles. These are already in the catalogue (`exercises.csv`, columns primary and secondary), so the API sends them with each exercise instead of copying them (HOW-2a).

## What this milestone does not do

- **No alert while the app is closed** (TMR-8). That needs push notifications and comes with "installable app reminders" in the backlog.
- **No videos, no AI pictures.** Exercises with only an AI-made picture get cues alone (G1-1 question 1).
- **No how-to for my own exercises** (HOW-3).
- **Nothing sent to the server** by the timer (TMR-7), and no new tables.

## How it works

1. On the Workout screen I tick set 1 of bench press done. A dark bar slides up at the bottom: "Rest 2:00", counting down, with a progress line, "Next: set 2 of 3, 82.5 kg × 8", and **−15 s**, **+15 s**, **Skip**.
2. I lock the phone. When I come back, the bar shows the right time, because it counts to a fixed end time. At zero the phone vibrates, beeps once and the bar says "Go: set 2 of 3". If I come back late, it says "Rest over 0:35 ago".
3. While the workout is open the screen stays on, shown by a small "Screen stays on" chip in the header.
4. **How to** on the exercise card opens a sheet: the pictures (start and end where there are two), numbered cues, "Works: Chest · Shoulders · Triceps", and the credit line of the pictures. It works in the gym without a network once the pictures have been seen once, or once the workout has been opened online.

## Rest timer (TMR)

- **TMR-1 Start.** Ticking a set done on the Workout screen starts the rest timer with that exercise's rest: the bottom of its planned rest range (EXP-3: 120 s for compounds, 60 s for isolation). An exercise with no plan (in my own workouts) rests **90 s**. **\[ASSUMPTION: 90 s, the middle of the range, since own workouts mix both kinds\]** Unticking a set does not start or stop the timer. Ticking another set while the timer runs starts it again from the full rest.
- **TMR-2 The bar.** As in the mock-up: a dark bar at the bottom of the Workout screen with "Rest" and the countdown (m:ss), a progress line, the next set ("Next: set 3 of 3" and its kg × reps when filled in), and **−15 s**, **+15 s** and **Skip**. −15 s never goes below 0:00 left; Skip ends the rest at once and closes the bar.
  - **TMR-2a Remembered.** After −15 s or +15 s, the new rest is remembered for that exercise on this phone and used next time, also in later workouts (for example 2:30 for bench press). The shortest rest is 15 s and the longest 10:00. The new rest is remembered at each tap. The buttons are named "−15 s, take off 15 seconds" and "+15 s, add 15 seconds" for screen readers and voice control (WCAG 2.5.3).
- **TMR-3 Zero.** At zero the phone vibrates (where the browser allows it; iPhone Safari does not), plays a short beep (setting **Sound at end of rest**, on by default) and the bar says "Go: set 3 of 4". When the exercise has no sets left, it says "Go: next exercise, Barbell row". The bar stays until I tick the next set, tap **Close**, or 2 minutes pass. The beep is made by the browser (Web Audio), so there is no sound file.
- **TMR-4 End time.** The timer keeps its end time, not a running count, so it is right after the screen locks, I switch apps or the browser reloads the page (it is kept on the phone with the workout's id). Coming back after zero shows "Rest over 0:35 ago" and does not beep again.
- **TMR-5 Screen stays on.** While the Workout screen is open the screen stays on (Wake Lock, where the browser supports it), with a chip "Screen stays on" in the header. When the browser refuses or does not support it, there is no chip and nothing else changes. Setting **Keep screen on during workouts**, on by default.
- **TMR-6 Last set.** No timer after the last set of the workout: when every set of every exercise that is not skipped is done.
- **TMR-7 Offline.** The timer works offline and sends nothing to the server.
- **TMR-8 Closed app.** An alert while the app is fully closed needs push notifications and comes later.
- **TMR-9 Settings.** In Profile, the **Training** section holds the two settings (TMR-3, TMR-5) and **Reset rest times** (forgets the TMR-2a changes). They are saved on this phone. *(Replaced on 23 Dec 2026 by ORG-8b, for the place of the settings, which is Training settings: [redesign.md](redesign.md).)*
- **TMR-10 Accessible.** The countdown is not read out every second; the bar's label is read when the rest starts and the "Go" message is announced once (polite live region). All buttons are at least 44 px, and the bar works at 200% text size (A11Y rules of milestone 7).

## How-to (HOW)

- **HOW-1 Cues.** Every catalogue exercise has 3 to 5 short cues in English and Serbian (Latin script), for example "Feet shoulder-width, chest up" / "Stopala u širini ramena, grudi gore", in a new file `exercise-howto.csv` (where it lives: decision 1). A check in every build fails when an exercise has fewer than 3 or more than 5 cues, a cue is missing in either language, a cue is longer than 90 characters, or a row names an exercise that is not in the catalogue.
- **HOW-2 The sheet.** A **How to** button on each exercise card (Workout screen), on each exercise of a planned session (Plan screen), and next to each option in the Swap list opens a popup in the middle of the screen, on phones too (Petar, 21 Dec 2026; the mock-up showed a bottom sheet): "How to" and the name, the pictures (MED-7), the numbered cues in the app's language, "Works" with the main muscle highlighted and the secondary muscles, and the credit line of the pictures (MED-4a). Close, Escape or a tap beside the popup closes it. Like every sheet, it sits over the whole page, so the Skip / Next exercise bar never shows above it.
  - **HOW-2a Muscles.** The API adds `primaryMuscle` and `secondaryMuscles` to every exercise it sends (planned exercises, swap options and the exercise list), from `exercises.csv`. Workouts saved on the phone before this release have no muscles; their sheet leaves the Works line out.
  - **HOW-2b Cues reach the phone with the app.** The cues are part of the web app's files (about 25 KB), so they work offline from the first start, like the translations. The HOW-1 check also reads the API's `exercises.csv`, so the two can't drift apart. **\[ASSUMPTION, decision 1\]**
- **HOW-3 My own exercises** (GYM-07c) have no how-to; the button is hidden.
- **HOW-4 Ours.** Cues are written by Claude and reviewed by Petar; they are ours and need no credit. Petar reviews them as a table in the delivery (`notes/rest-timer-howto/cues-review.md`) before he commits.

## Media (MED)

- **MED-1 Manifest.** `exercise-media.csv` (next to the cues, decision 1) lists each file: exercise id, frame (1 or 2), file name, source link, author, licence, changes made (for example "resized to 720 px, converted to WebP"), and an optional note in English and Serbian for a close variant (MED-1a).
  - **MED-1a Close variant.** When the picture shows a close variant (G1-1: 7 gym exercises, for example the seated barbell press for the standing overhead press), the note says what differs, for example "The picture shows the seated version; stand for this one." It is shown under the pictures.
- **MED-2 Build check.** A check in every build fails when a file in the media folder has no manifest row or a row has no file, the licence is not CC0, public domain, CC BY or CC BY-SA (or OWN, Petar's own), a non-OWN row has no author or source, a row names an exercise that is not in the catalogue, or all media together pass 100 MB. wger files with no author name use "wger.de contributors" (G1-1).
- **MED-3 Size.** Images are WebP, at most 720 px wide and 120 KB each.
- **MED-4 Credits.** The **Sources and licences** page gets a section **Exercise pictures**: one line per exercise with its picture files, author, licence (linked to the licence text) and source links. The section says what we changed (white background, trimmed, resized, WebP) and that CC BY-SA pictures we changed are shared under the same licence.
  - **MED-4a Credit on the sheet.** The How to sheet shows a short credit line under its pictures, for example "Pictures: Everkinetic, CC BY-SA 3.0, via wger.de. We made the background white, trimmed and resized them." with a link to the Sources page.
- **MED-5 Loading and offline.** Pictures are loaded only when the sheet opens, and are not part of the files cached at install (like the scanner, SCN-2). The service worker keeps every picture it has shown in its own cache, which survives app updates. In addition, opening a workout while online loads that workout's pictures in the background, so How to works offline in the gym later. **\[ASSUMPTION: the plan said "this week's planned exercises"; one workout at a time is simpler and uses less data\]**
- **MED-6 Base address.** The picture address is a base URL setting (`VITE_MEDIA_BASE_URL`, empty by default = the web app itself) plus the file name. Moving to object storage later changes only that setting and the CSP.
- **MED-7 No picture.** Exercises with no cleared picture show the cues alone, with no empty frame. With one picture the frame is full width; with two, side by side as in the mock-up; with more (walking lunge has 4), the first and the last. **\[ASSUMPTION\]**
- **MED-8 Which pictures.** The pictures started from the approved G1-1 list. Before each file goes in, Claude checks the per-image licence again through the wger API (checked again on 21 Dec 2026: all still CC BY-SA 3.0 or 4.0, none newly marked AI) and looks at it: wrong form, a watermark or a brand logo means it is dropped.
  - **MED-8a Build finding (21 Dec 2026).** Looking at the files showed that most non-Everkinetic wger uploads are very likely copied from commercial sites (watermarks such as Fitnessvolt, HOIST and "StrengthTraining", stock photos, the same 3D anatomy renders sold by fitness sites, one clearly AI-made picture not marked as AI). Their wger licence would not protect us if the uploader had no right to share them, so **only Everkinetic drawings are used**: from wger where wger has them (CC BY-SA 3.0, plus two drawings in the same style by wger.de), and otherwise from the Everkinetic open data repository on GitHub (`github.com/everkinetic/data`, CC BY-SA 4.0; its separate `images-ai` folder is not used). Wikimedia Commons refused the sandbox (rate limit), so nothing comes from there.
  - **MED-8b Result.** 46 of the 56 gym exercises have 2 pictures each (92 files, about 1.8 MB), all in one drawing style; 10 of them are close variants with a note (MED-1a). 10 have cues only: goblet squat, bodyweight squat, pike push-up, cable lateral raise, face pull, hanging knee raise, dumbbell calf raise, bodyweight calf raise, dumbbell leg curl and dead bug.

## Worked examples (TMR-a to TMR-e)

| Case | Given | Expected |
| --- | --- | --- |
| TMR-a | Bench press planned 3 × 6 to 8, rest 120 to 180 s; I tick set 1 at 18:00:00 | Bar shows "Rest 2:00", next "set 2 of 3"; at 18:02:00 "Go: set 2 of 3" with one beep |
| TMR-b | As TMR-a, I tap +15 s twice, then the rest ends | Rest was 2:30; the next bench press rest (same or later workout) starts at 2:30 |
| TMR-c | As TMR-a, the phone is locked from 18:00:10 to 18:02:35 | On return the bar shows "Rest over 0:35 ago", no beep |
| TMR-d | Lateral raise is the last exercise, sets 1 and 2 of 3 done, I tick set 3; every other exercise is done or skipped | No timer (TMR-6) |
| TMR-e | Own workout, I tick set 1 of a catalogue exercise with no plan | Bar shows "Rest 1:30" (TMR-1) |

## Screens and code (for review)

- **Web:** `web/src/workout/restTimer/` (timer rules as pure functions: start, adjust, remaining, phase; a `useRestTimer` hook; `RestTimerBar.tsx`; `wakeLock.ts`; `beep.ts`), `web/src/howto/` (`exercise-howto.csv` loader, `HowToSheet.tsx`, `HowToButton.tsx`, `mediaManifest.ts`), media files in `web/public/exercise-media/`, the Sources page section, Profile Workout section, service worker media cache.
- **Catalogue files:** to be readable by both the API check and the web build, `exercise-howto.csv` and `exercise-media.csv` live in `web/src/howto/catalogue/`; the web check (HOW-1, MED-2) reads the API's `exercises.csv` from the repo in CI. **\[ASSUMPTION, decision 1\]**
- **API:** `primaryMuscle`, `secondaryMuscles` on `PlannedExerciseResponse` and `ExerciseItem`, contract updated (`contract/openapi.yaml`). No new endpoint.
- **E2E-20** Playwright: open a workout online, go offline, tick set 1, see "Rest 2:00" counting down, move the clock past zero, see "Go: set 2 of 4" (the beginner plan's first exercise has 4 sets), open How to and see the cues, the muscles and the picture (served from the cache). E2E-14 also checks the Workout screen with the rest timer and the How to sheet.

## Decisions for Petar

1. **Where the cues and the picture list live.** Recommended: **in the web app** (`web/src/howto/catalogue/`), bundled with the app so How to works offline from the first start, and checked in every build against the API's exercise catalogue. The alternative is a new API endpoint for the cues: one place with the catalogue, but How to then needs a network once per phone and a copy kept on the phone.
2. **Rest timer defaults.** Recommended: the **bottom of each exercise's planned rest** (2:00 compound, 1:00 isolation), 1:30 when there is no plan, and **−15/+15 remembered per exercise on this phone**. The alternative is the middle of the range (2:30 and 1:15).
3. **Picture set.** Recommended: **the approved G1-1 list, gym only now**: about 47 exercises with pictures (40 same, 7 close variant with a note), 9 with cues only, about 3 to 5 MB in total; kettlebell pictures in M11. (Approved; see MED-8a for what the build changed.)
