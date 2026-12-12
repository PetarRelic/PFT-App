# Step sync: daily steps from iPhone Health (milestone "Step sync", before M9)

Petar wants his daily steps logged by themselves, without typing them, at about 23:00 every day. A website cannot read Apple Health or Android Health Connect; only an installed app can. Apple's own **Shortcuts** app can: it reads today's steps from Health and sends them to our API on a schedule. This milestone builds the API side, a personal **step sync key** in Profile, and a step-by-step setup guide in English and Serbian. The same endpoint is made so the planned Android app (Health Connect, daily background job) can reuse it without changes.

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Prefix: **SYNC** (step sync), and DAT, UI, PRIV and E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change. The decisions at the end need Petar's answer before coding starts.

Draft written 12 Dec 2026 by Claude. Approved by Petar on 12 Dec 2026, all 3 decisions as recommended.

## What this milestone does not do

- **No iPhone or Android app.** iPhone uses Apple's free Shortcuts app; the Android app comes later and reuses the endpoint (SYNC-12).
- **No other Health data.** Only steps. Weight from a smart scale, sleep or workouts can follow later on the same pattern.
- **No exact-time guarantee.** iOS runs the automation at 23:00, but Health data is locked while the phone is locked, so a run on a locked phone can fail. The guide adds a morning backup run (decision 2), and the endpoint accepts yesterday's date so the backup fixes the day.
- **No new paid service.** Everything runs on the existing Render and Neon free tiers. One small request per user per day.

## How it works

1. In Profile, I press **Create step sync key**. The app shows the key once, with a **Copy** button and a link to the setup guide.
2. On my iPhone I build a shortcut that reads today's steps from Health and sends them with my key to the API.
3. I add a personal automation in Shortcuts: every day at 23:00, run the shortcut, without asking.
4. Each night the API saves the steps into that day's log, the same place as steps I type in myself. Progress shows them as usual: in the day's log and in the weekly summary.
5. Profile shows when the last sync arrived, so I can see it works. If my phone is lost, I press **Revoke** and the key stops working at once.

## Step sync key (SYNC-01 to SYNC-04)

- **SYNC-01 Create.** Given I am logged in and have no key, when I press **Create step sync key** in Profile, then the app shows a new key once, with **Copy**, and the text "Save it in your shortcut now. For your safety we can't show it again." Closing the dialog hides it for good.
- **SYNC-02 Format.** A key is `pft_steps_` followed by 43 random URL-safe characters (32 random bytes). The API stores only its SHA-256 hash, the same way it stores refresh tokens, so a database leak does not leak working keys. **\[ASSUMPTION\]**
- **SYNC-03 One key per user.** I have at most one key. **Create a new key** (shown when I already have one) replaces the old one, which stops working at once. **\[ASSUMPTION: one key is enough while only the Shortcut uses it; the table already allows a label, so the Android app can get its own key later\]**
- **SYNC-04 Revoke.** **Revoke** (with a confirm) deletes my key. Any later request with it gets 401. Deleting my account deletes my key (DAT-2).
- **SYNC-04a Only steps.** The key can only send steps. It cannot log in, read data, or call any other endpoint, and the normal access token cannot be used in its place.

## Sending steps (SYNC-05 to SYNC-11)

**Endpoint:** `POST /api/sync/steps`, header `Authorization: Bearer pft_steps_...` (decision 1), JSON body:

```json
{ "steps": 8123, "date": "2026-12-12" }
```

- **SYNC-05 Save.** Given a valid key, when the request has `steps`, then the API saves them as the steps of that day in my daily log (LOG-1) and answers 200 with `{ "date": "2026-12-12", "steps": 8123 }`. Weight and waist of that day are not touched.
- **SYNC-06 Date is optional.** Without `date`, the day is today in Serbian time (Europe/Belgrade), like every other date in the app. The iPhone shortcut leaves it out; the morning backup run and the Android app send it.
- **SYNC-07 Which days.** `date` may be today or up to 30 days back, the same window as the log form (UI-2). A future date or an older one gets 400 with code `SYNC_DATE_OUT_OF_RANGE`.
- **SYNC-08 Same day again.** Sending the same day again replaces that day's steps with the new number (decision 3). Running the shortcut twice, or the morning backup after the 23:00 run, is safe.
- **SYNC-09 Steps values.** Steps must be a number from 0 to 100,000 (LOG-2). Shortcuts may send a decimal such as `8123.0` or `8123.6`; the API rounds to the nearest whole number. A missing, negative, larger or non-number value gets 400 with code `SYNC_STEPS_INVALID`. **\[ASSUMPTION: rounding\]**
- **SYNC-10 Bad key.** A missing, unknown, revoked or replaced key gets 401 with code `SYNC_KEY_INVALID` and the title "This step sync key no longer works. Make a new one in Profile." The answer never says whether a key ever existed.
- **SYNC-11 Too many requests.** A key may send at most 30 requests per hour. More get 429 with `Retry-After`. Normal use is 1 or 2 a day. The limit is kept in memory (one API instance), like the idea behind the login throttle. **\[ASSUMPTION\]**
- **SYNC-11a Last sync.** Each accepted request records the time on the key (`last_used_at`). Profile shows "Last sync: today 23:00" (or "Never" until the first one).
- **SYNC-11b Logs.** The API logs one INFO line per accepted sync and one WARN line per rejected one, with the reason, but never the key, the email or the step count.

## Reuse by the Android app (SYNC-12)

- **SYNC-12** The Android app (later) reads the day's steps from Health Connect in a daily background job (WorkManager, about 23:00, plus a catch-up for missed days on the next run) and calls the same endpoint with `date` set. No API change is needed for that. The Android milestone may add a second key with its own label (SYNC-03).

## Setup guide (SYNC-13, SYNC-14)

- **SYNC-13 Where.** A **Set up on iPhone** link on the step sync card opens a guide page at `/help/step-sync`, in the app's language (English or Serbian). It works without logging in so it can be opened on the phone. **\[ASSUMPTION\]**
- **SYNC-14 Content.** The guide has numbered steps. Action names stay in English in both languages, because that is what Shortcuts shows on most phones in Serbia. **\[ASSUMPTION\]** The steps:
  1. In PFT, Profile, **Create step sync key**, then **Copy**.
  2. Open **Shortcuts**, tap **+**, name the shortcut "PFT steps".
  3. Add **Find Health Samples**: Type **Steps**, Start Date **is today**, Group By **Day**. (Grouping by day gives the same total as the Health app when both an iPhone and a watch count steps.)
  4. Add **Calculate Statistics**: **Sum** of Health Samples.
  5. Add **Get Contents of URL**: URL = the app's own address + `/api/sync/steps` (for Petar `https://pft-web-x2hy.onrender.com/api/sync/steps`; the web app passes `/api` on to the API, like every other call), Method **POST**, Header `Authorization` = `Bearer ` + your key, Request Body **JSON** with one Number field `steps` = Statistics.
  6. Tap ▶ once. Allow Health access when asked. You should see `{"date": ..., "steps": ...}`. In PFT, Progress, Log shows today's steps.
  7. **Automation** tab, **+**, **Time of Day**, 23:00, **Daily**, choose **Run Immediately**, turn off **Notify When Run**, pick "PFT steps".
  8. Optional morning backup (decision 2): duplicate the shortcut as "PFT steps yesterday", set Start Date to **yesterday**, add a Text field `date` = yesterday formatted `yyyy-MM-dd`, and add an automation **When my alarm is stopped**, or at 07:00. It saves yesterday's final count, including steps after 23:00 and nights when the 23:00 run failed.
  9. Troubleshooting: "This step sync key no longer works" means make a new key and paste it in step 5; the first request after a quiet night can take up to a minute while the server wakes up (Render free tier), so leave the default timeout.
- **SYNC-14a Copy-paste help.** The guide shows the API address and the header name with **Copy** buttons, so nothing needs to be typed on the phone.

## Data, API, privacy

- **DAT-12** Flyway migration **V6** adds `step_sync_key` (id, user, label, key hash unique, created at, last used at); deleting a user deletes it. The v1.1 migrations move up by one (kettlebell V7, food scanning V8, trainer feature V9 and V10). **\[ASSUMPTION\]**
- **API contract.** `contract/openapi.yaml` gets the step sync endpoint and three Profile endpoints (get key status, create, revoke) before the controllers are written. The status answer has `exists`, `createdAt` and `lastUsedAt`, never the key.
- **Security.** The step sync endpoint has its own security chain: no JWT, no cookies, no CORS (Shortcuts and Android are not browsers). The key is compared by its hash. Keys never appear in logs or error answers.
- **PRIV-01j Export.** The data export gains `stepSyncKey`: created at and last used at (never the hash). The export coverage test fails until it is added.
- **PRIV-02d Privacy page.** One new paragraph: "If you set up step sync, your iPhone's Shortcuts app sends one number a day, your step count, to the app with your private key. Nothing else from Apple Health is read or sent. You can revoke the key in Profile."

## UI

- **UI-11 Profile card "Step sync".** Between the existing cards and "Your data". States: no key (text "Log your steps from iPhone Health every night, automatically." and **Create step sync key**); key exists ("Last sync: ..." , **Set up on iPhone**, **Create a new key**, **Revoke**). Phone-first, uses the existing card and button styles, English and Serbian texts.
- **UI-12 Key dialog.** Shows the key in a monospace box with **Copy** (a "Copied" toast) and **Open the setup guide**. Closing asks nothing; the key is gone.

## Acceptance

- **E2E-27** Playwright: create a key in Profile, send steps with it through the API (as Shortcuts would), Progress, Log shows them for today and Profile shows the last sync; revoke, the next send gets 401.
- **SYNC-A1 Manual check on Petar's iPhone.** Petar follows the guide; the 23:00 run on two nights and the morning backup once arrive; the number matches the Health app within the steps taken after the run. Results noted in `notes/step-sync-check.md`.

## Decisions for Petar

1. **Key in a header, not in the link.** The shortcut sends the key in the `Authorization` header (recommended): links end up in server and proxy logs, headers do not. Alternative: a personal link with the key inside it, slightly easier to paste in Shortcuts.
2. **Morning backup run in the guide.** Recommended as an optional step: Health is locked while the iPhone is locked, so a 23:00 run on a locked phone can fail, and steps after 23:00 are missed. The morning run sends yesterday's final total. Alternative: 23:00 only.
3. **Last sync wins.** A sync replaces that day's steps, even ones I typed in myself (recommended, because the phone counts more completely, and I can still fix the number by hand afterwards). Alternative: keep the larger of the two.
4. **Placement.** This milestone goes before M9 (dinner helper), as Petar asked on 12 Dec 2026. Plan updated: `docs/plans/v1.1-feature-plan.md`.
