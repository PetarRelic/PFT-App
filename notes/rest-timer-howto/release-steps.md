# Rest timer and how-tos (M10): release steps

1. Read `cues-review.md` in this folder and change any cue you don't like (HOW-4). Tell me, or edit `web/src/howto/catalogue/exercise-howto.csv` yourself.
2. Put the 92 pictures in place: extract `exercise-media.zip` (in this folder) into `web/public/`, replacing what is there, so you get `web/public/exercise-media/*.webp` (about 1.5 MB). The file transfer re-encodes single pictures and makes them bigger, so the zip is the exact copy. `web/src/howto/catalogueChecks.test.ts` checks the sizes.
3. Commit everything in `delivery-files.txt` plus this notes folder (without `exercise-media.zip`, which you can delete after extracting), as one commit with `commit-message.txt`, and push to main.
4. No new packages and no database change, so `npm ci` and Flyway have nothing new to do. M10 takes no migration number (V8 stays with M13, V9 with M11).
5. CI runs the API tests, the web tests and the end-to-end tests, including the new E2E-20 (`web/e2e/restTimer.e2e.ts`).
6. Render deploys after green CI. Nothing to set: `VITE_MEDIA_BASE_URL` stays empty, so pictures come from the web app itself and the CSP needs no change.
7. Checks on the live app (on the phone):
   - Plan: each exercise has a **How to** button. Barbell back squat shows 2 pictures, 4 steps and "Works"; Goblet squat shows steps only.
   - Start a workout, fill a weight and tick set 1: the dark rest bar shows 2:00 (or 1:00 for isolation exercises) and the next set. Try +15 s, then Skip.
   - Let a rest run out with the phone in your hand: it vibrates (and beeps, if on) and shows "Go: set 2 of …".
   - Profile, Training: **Sound at end of rest**, **Keep screen on during workouts** and **Reset rest times**.
   - Sources and licences: the new **Exercise pictures** section.
   - Gym test: open the workout at home on Wi-Fi, then in the gym turn on airplane mode and open How to; the pictures should still show.
8. Note: the iPhone does not vibrate from a web page (Safari has no vibration), so on iPhone the end of a rest is the beep and the Go bar only.
