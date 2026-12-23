# Sleep log (milestone 14)

Every user can log last night's sleep: how many hours, and how good it was from 1 to 5. It goes into the same daily entry as weight, waist and steps, gets a quick card on Today in the morning, and a line in the weekly summary.

The stories SLP-01 and SLP-02 come from the trainer spec (`docs/specs/trainer-clients.md`), whose decisions Petar accepted on 10 Dec 2026. On 22 Dec 2026 Petar asked to build the sleep log on its own, as M14, and to move everything about trainers to its own milestones. This spec copies the two stories and fills in what they left open.

Each criterion has an ID, and every one that code can prove gets a test with that ID. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change; the ones worth a look are under Decisions.

Written 22 Dec 2026 by Claude.

## What this milestone does not do

- **Nothing about trainers.** Invites, consent, sharing and the trainer's client view are M15; trainer comments and notifications are M16.
- **No sleep advice**, and sleep changes no calorie target, check-in or workout (SLP-02c).
- **No import** from Apple Health, a watch or another app. Sleep is typed in. The step sync key sends steps only.
- **No bedtime and wake-up times**, no naps, no sleep chart.

## Log sleep (SLP-01)

As a user, I want to log last night's sleep so that I see how I recover.

- **SLP-01a Values.** On the daily log form I can enter **hours slept**, 0 to 16 in steps of 0.25 h, and **quality**, 1 (very bad) to 5 (very good). Both are optional, and one can be logged without the other. The date is the day I woke up.
- **SLP-01b Daily log rules.** Sleep is part of the day's one entry (LOG-1): saving again replaces it, clearing it removes it, and the same 30 days back apply (PROG-01b). An entry with only sleep is allowed.
- **SLP-01c Rounding.** Hours are kept to the nearest quarter: 7.4 becomes 7.5. A decimal comma works too (ONB-4). **\[ASSUMPTION: rounded like weight is rounded to 0.1, not refused\]**
- **SLP-01d Errors.** Hours over 16 or a quality outside 1 to 5 save nothing and show the allowed range at the field, like the other values (PROG-01d).
- **SLP-01e Quality buttons.** Quality is five buttons, 1 to 5, with "Very bad" and "Very good" under the ends. Tapping the chosen one again clears it. **\[ASSUMPTION\]**

## Sleep on Today and Progress (SLP-02)

- **SLP-02a Morning card.** Today shows a **Last night's sleep** card, just above the morning weight, from 04:00 to 12:00 Belgrade time, until sleep (hours or quality) is logged for today. It has hours, quality and Save. After saving, the card goes away and "Sleep saved" is said once in its place. Offline it is not shown (PWA-5). **\[ASSUMPTION: the hours; before 04:00 most people are still up and it would ask about a night that has not happened\]** *(Replaced on 23 Dec 2026 by ORG-1, the morning card with one Save for sleep and weight: [redesign.md](redesign.md).)*
- **SLP-02b Any time of day.** After 12:00, or to correct a value, sleep is on the full log form: on Today under Morning weight, now called **Steps, waist and sleep**, and on Progress under **Log**.
- **SLP-02c Weekly summary.** The summary of a finished week gets a line such as "Sleep: 7.1 h a night, quality 3.8 (6 of 7 nights)". Nights are the days with hours or quality. Each average is over the days that have that value, to 0.1. With only one of the two logged, only that one is shown. With none, "Not logged". Sleep is not used by any other rule.
- **SLP-02d Up to date.** Saving or deleting a day on Progress loads the weekly summary again. Until now it kept the old numbers until the screen was opened again, for every value.

## Fix that comes with it: quick entries keep the rest of the day (LOG-6)

The Morning weight row on Today is meant to keep the day's waist and steps (HOME-01f), but the API replaces the whole day, so saving a weight there removed the waist and steps already logged that day. With two quick cards on Today, saving the weight would also have removed the sleep.

- **LOG-6** The API can change some of a day's values and keep the others: `PATCH /api/progress/days/{date}`. The Morning weight row and the sleep card use it. The full log form still replaces the day, so that clearing a field removes the value.

## Data, API and privacy

- **DAT-14** Migration **V9** adds `sleep_hours NUMERIC(4,2)` (0 to 16) and `sleep_quality SMALLINT` (1 to 5) to `daily_log`, and lets a row hold only sleep. Existing rows are not changed. Kettlebell plans move to V10 and coaching to V11.
- **API-3** `DayLogRequest` and `DayLog` get `sleepHours` and `sleepQuality`; `WeekSummary` gets `sleepHoursAverage`, `sleepQualityAverage` and `sleepNights`. All in `contract/openapi.yaml`.
- **SYNC-08** Step sync and the weight from Profile (LOG-4) keep the day's sleep.
- **PRIV-01l** Sleep is in the data export, inside `dailyLogs`, and goes when the account is deleted (LOG-5).
- **PRIV-02f** The privacy page names sleep in "What we store". Nobody else sees it.

## End-to-end check

- **E2E-25** A user saves last night's sleep on the Today card, then the weight, and finds both on the log form; logs sleep for two nights of last week, and the weekly summary shows the averages. It runs at 390 and 1280 px, with the browser clock fixed at 08:00 so that it passes at any time of day. The trainer half of the old E2E-25 is now E2E-29, in M15.

## Decisions for Petar

Built as recommended; each is a small change later.

1. **When the card shows.** 04:00 to 12:00. Another end time is one constant.
2. **How hours are typed.** As a number, 7.5 for 7 h 30 min, like the other fields on the form. The other way is bedtime and wake-up time, which is more typing every morning.
