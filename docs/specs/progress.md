# PROG: Progress tracking and weekly check-in (milestone 5)

Milestone 5 of the [implementation plan](../plans/implementation-plan.md): a user logs their weight (and, when they want, their waist and steps), sees a weight trend with a 7-day average and the goal line, gets a summary of each finished week, and gets a weekly check-in that suggests a 100 kcal change when the scale has stalled or is falling too fast. It builds on the product spec stories PROG-01 to PROG-05 and on the rules [ADJ](rules/adj.md), [CAL](rules/cal.md) and [MAC](rules/mac.md). It also picks up step logging, which milestone 4 moved here.

Each criterion has its story ID plus a letter (for example `PROG-01a`), and every one gets a test with that ID before the code is written. The worked examples ADJ-a to ADJ-k become tests with those names too. New criteria use the prefix LOG (daily log mechanics), CHK (weekly check-in), DAT, UI and E2E as in milestones 3 and 4. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 30 Nov 2026 by Claude. Approved by Petar on 30 Nov 2026, as written.

## Where the rules spec and the product spec differ

As in milestone 4, the rules spec wins, and the product spec stories are updated to point at the rules. **\[ASSUMPTION\]**

- **Weight range:** PROG-01 says 30 to 300 kg. Onboarding uses 35 to 300 kg (Petar, 29 Nov 2026), so logged weights use 35 to 300 kg too.
- **Food logging condition:** PROG-04 says food logged on at least 5 of 7 days in each of the 2 weeks. ADJ-9 says at least 5 of the last 7 days. ADJ-9 is used.
- **Data needed:** PROG-04 says 14 or more days of weight data. ADJ-1 says each week needs at least 4 weigh-ins, and ADJ-3 compares 3 weekly averages (2 weekly rates). ADJ is used.
- **Progress photos:** ADJ-8 asks for photos every 4 weeks, but the product spec puts photos out of scope for v1. No photos in v1.

## What milestone 5 does not do yet

- **Food logging** comes with meals in milestone 6. Until then no day counts as "food logged", so the weekly summary shows the calorie line as "Comes with meal logging", and a slow week leads to `LOG_FOOD_FIRST` instead of a cut (see decision 2).
- **Diet break (ADJ-7)**, after 12 weeks in a deficit, comes in a later milestone. The earliest any user can reach 12 weeks is late February 2027. **\[ASSUMPTION\]**
- **Reminders** are cards inside the app, not push notifications or emails (product spec: no push in v1).
- **Charts of lifts.** The weekly summary shows top sets (PROG-03d), but a chart per exercise comes later. **\[ASSUMPTION\]**

## Daily log (PROG-01, PROG-05, steps)

**PROG-01 Log weight.**

- **PROG-01a** Given today, when I enter a weight between 35 and 300 kg (steps of 0.1 kg), then it is saved for today. A second entry on the same day replaces the first.
- **PROG-01b** Given I forgot a day, I can pick any date from today back to 30 days before today and log for that date. A date older than that, or in the future, is refused with `DATE_OUT_OF_RANGE`.
- **PROG-01c** Given a wrong entry, I can change it or delete it, within the same 30 days. **\[ASSUMPTION\]**
- **PROG-01d** Given a value outside the range, then the field shows the allowed range and nothing is saved (same field errors as onboarding).
- **PROG-01e** "Today" is the date in Europe/Belgrade, as in milestone 4 (GYM-02e).

**PROG-05 Waist.**

- **PROG-05a** On the same log form I can enter my waist in cm, measured at the navel, between 40 and 200 cm (steps of 0.1 cm), for the same dates as weight. **\[ASSUMPTION: range\]**
- **PROG-05b** Given no waist entry in the last 7 days, then Progress shows a card "Measure your waist this week" with a short how-to (morning, before eating, at the navel). That card is the weekly reminder. *(Replaced on 23 Dec 2026 by ORG-9c, the reminder is one row on Today only: [redesign.md](redesign.md).)*

**LOG Daily log mechanics and steps.**

- **LOG-1** Weight, waist and steps for one day are one entry. Each value is optional, but an entry needs at least one of them. Saving a day only changes the values I send; clearing a value removes it. **\[ASSUMPTION\]** Sleep joined the entry in milestone 14 ([sleep-log.md](sleep-log.md)).
- **LOG-2** Steps are a whole number from 0 to 100,000 for the day. Today shows the step target next to them: 8,000 (EXP-6), plus any step increase from ADJ-4. **\[ASSUMPTION: steps were moved here from milestone 4\]**
- **LOG-3** The weight from onboarding counts as the first weight entry, on the plan date. Accounts made before milestone 5 get that entry from their saved profile when the database is migrated. **\[ASSUMPTION\]**
- **LOG-4** Logging a weight does not change the calorie target by itself. The target changes only through the weekly check-in (CHK) or by editing the weight in Profile. Editing the weight in Profile also saves it as today's weight entry. **\[ASSUMPTION\]**
- **LOG-5** Entries belong to the user who logged them, and deleting the account deletes them (NFR-04, DAT-2).

## Weight trend (PROG-02)

- **PROG-02a** Given at least 2 weight entries, when I open Progress, then I see a chart of daily weights as dots, the 7-day moving average as a line, and the goal weight as a dashed line. When the goal is below the chart, the line sits at the bottom edge with "Goal 85 kg, below this view", as in the mock-up.
- **PROG-02b** The 7-day moving average for a day is the mean of the weights logged in the 7 days ending on that day. Days with no entry are skipped, not counted as zero. The line has a point on each day that has an entry. **\[ASSUMPTION\]**
- **PROG-02c** I can switch the chart between the last 4 weeks (default), the last 3 months, and all entries.
- **PROG-02d** Above the chart I see the current 7-day average (the average for today, or for the latest day with an entry).
- **PROG-02e** **Since start** is the current 7-day average minus the first weight entry (LOG-3), to 0.1 kg.
- **PROG-02f** **Rate** is the average of the last 7 days minus the average of the 7 days before that, in kg per week to 0.1 kg. Each window needs at least 2 weigh-ins; otherwise the rate shows "Need more weigh-ins". **\[ASSUMPTION: the check-in (CHK) uses whole Monday-to-Sunday weeks with 4 weigh-ins (ADJ-1); this tile shows the latest days so it moves sooner\]**
- **PROG-02g** **Waist** shows the change from my first waist entry to my latest, to 0.1 cm, or "Not logged yet".
- **PROG-02h** Given fewer than 2 weight entries, then instead of the chart I see "Log your weight on a few mornings to see your trend" and the log form.

## Weekly summary (PROG-03)

- **PROG-03a** Given at least one finished week (Monday to Sunday) since my plan date, then Progress shows the summary of the last finished week, and I can go back to earlier weeks one at a time.
- **PROG-03b** **Weight change:** this week's average minus last week's average, to 0.1 kg. When either week has no weigh-ins, it shows "Not enough weigh-ins".
- **PROG-03c** **Sessions done:** planned sessions with a logged workout, out of the sessions planned that week, from the milestone 4 plan. Only lifting days count, because cardio days cannot be logged yet. Own workouts that week are counted on a line of their own. Given "Follow the app's gym plan" is off (GYM-07g), only the own workouts line is shown.
- **PROG-03d** **Top sets:** for the up to 3 exercises with the most sets that week, the best set (heaviest weight, then most reps at that weight), with an up, same or down mark against the best set of the same exercise in the week before it was done. Body-weight exercises compare reps. **\[ASSUMPTION: the mock-up shows one top set; this is ADJ-8's strength trend in a short form\]**
- **PROG-03e** **Days within 10% of the calorie target:** shows "Comes with meal logging" until milestone 6.
- **PROG-03f** **Steps:** the average of the days with steps logged, and on how many days, for example "7,950 a day (5 days)". **Waist:** the latest waist that week and the change from the week before, when logged.

## Weekly check-in (PROG-04, PROG-05, ADJ)

The check-in runs on the last finished week. It is worked out when asked, from the logs, like the gym plan; only my answers to its suggestions are stored (DAT-6).

**CHK Check-in rules.** The ADJ examples ADJ-a to ADJ-k pass as tests, with the targets and step numbers from the table.

- **CHK-1** Week W is the last finished week. The check-in uses the weekly averages of weeks W-2, W-1 and W, and the two rates W-2 to W-1 and W-1 to W (ADJ-2), in % of body weight to 2 decimals.
- **CHK-2** Given any of the three weeks has fewer than 4 weigh-ins, the result is `INSUFFICIENT_DATA` (ADJ-1, example ADJ-e), and Progress says how many more weigh-ins a week are needed. Weeks before the plan date count like any other week if they have entries. **\[ASSUMPTION\]**
- **CHK-3** The results, in this order of checks:
  - both rates over 1.0% → `TOO_FAST`, suggest +100 kcal (ADJ-5, ADJ-b);
  - both rates under 0.25% and the waist went down 1.0 cm or more from week W-2 to week W → `RECOMPOSITION`, no change, with "You are likely losing fat and gaining muscle" (ADJ-10, PROG-05, ADJ-h);
  - both rates under 0.25% and food logged on fewer than 5 of the 7 days of week W → `LOG_FOOD_FIRST`, no change (ADJ-9, ADJ-j);
  - both rates under 0.25% → `TOO_SLOW`, suggest −100 kcal (ADJ-3, ADJ-a, ADJ-i), or, when that would go below the CAL-4 floor, `FLOOR_REACHED`, calories stay and the step target rises by 1,500 a day (ADJ-4, ADJ-d);
  - both rates from 0.25% to under 0.5% → `SLOW_BUT_OK`, no change, "Slow but on track" (ADJ-11, ADJ-k);
  - anything else, including the two rates pointing different ways → `ON_TRACK`, no change, "On track at 0.5% a week" with the latest rate (ADJ-c, ADJ-f).
- **CHK-4** The waist change in CHK-3 uses the latest waist entry in week W-2 and the latest in week W. With no waist entry in either week, the waist does not count (ADJ-i, ADJ-j). **\[ASSUMPTION\]**
- **CHK-5** Given an accepted change, the next change needs two full weeks on the new target: weeks W-1 and W must both start on or after the day it was accepted. Until then the result is shown, but with no suggestion ("Give the new target two weeks"). **\[ASSUMPTION: ADJ says "only after 2 weeks pointing the same way"; without this, a cut on Monday could be followed by another cut a week later from the same data\]**
- **CHK-6** Given the current 7-day average is at or below the goal weight, the check-in shows "You reached your goal" with a link to set a new goal in Profile, and makes no suggestion. **\[ASSUMPTION\]**

**PROG-04 Suggestions.**

- **PROG-04a** Given a `TOO_SLOW`, `TOO_FAST` or `FLOOR_REACHED` result, then Progress and Today show a card with the suggestion in plain words, the new number, and **Accept** and **Not now**. *(Replaced on 23 Dec 2026 by ORG-9b, Today only has one line that opens the check-in on Progress: [redesign.md](redesign.md).)*
- **PROG-04b** Given I accept, then the change is saved with the date, and from then on the calorie target is the CAL result plus the sum of all accepted changes, never below the CAL-4 floor. Macros are worked out again from the new target (MAC), and Today, Profile and the summary show the new numbers. A `FLOOR_REACHED` acceptance raises the step target by 1,500 instead.
- **PROG-04c** Given I choose Not now, then my choice is saved, and the same suggestion is not shown again for 7 days. The next week's check-in may suggest it again.
- **PROG-04d** A suggestion can only be answered once, and only while it is the current one; a second answer, or an answer to an older week, gives `409 SUGGESTION_CLOSED`. **\[ASSUMPTION\]**
- **PROG-04e** Given I edit my weight, activity level, goal or pace in Profile (PRF-05b), then the CAL result is worked out again, and the accepted changes stay on top of it (ADJ-6). **\[ASSUMPTION\]**

**ADJ-6 New weight.**

- **CHK-7** Given the 7-day average of week W is 2 kg or more below the weight in my profile (the weight of the last CAL calculation), then the profile weight becomes that average (to 0.1 kg), and CAL, MAC and the goal date are worked out again with it. Accepted ±100 kcal changes stay on top (ADJ-g). This happens without asking, and Progress shows "Targets updated for your new weight: 2,380 kcal" once. **\[ASSUMPTION: ADJ-6 says "rerun", not "suggest"\]**
- **CHK-8** CHK-7 is skipped when the new weight would be at or below the goal (CHK-6 applies instead).

## API and data

- **API-1** New endpoints, written into `contract/openapi.yaml` before the controllers: save or delete one day's log, the progress overview for a range (entries, averages, tiles, waist card, check-in), the summary for one week, and answering a suggestion. Exact paths are set in the contract after this spec is approved.
- **DAT-6** Flyway migration V3 adds `daily_log` (user, date, weight, waist, steps; one row per user and date) and `plan_change` (user, week, kind, kcal change, step change, answer, answered at). It copies each existing profile's weight into `daily_log` on its plan date (LOG-3). Deleting a user deletes these rows too. **\[ASSUMPTION: one table for the three daily values, instead of the product spec's separate WeightEntry and WaistEntry, because they are logged on one form\]**
- **DAT-7** The calorie target is not stored; it is CAL from the profile plus the accepted changes (PROG-04b), so a profile edit can never lose them.

## Screens

The screens follow the approved [progress mock-up](https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F) at 390 px, in light and dark, in both languages.

- **UI-1** A new **Progress** tab, between Plan and Profile, with: the 7-day average and the 4W / 3M / All switch, the chart, the three tiles (Since start, Rate, Waist), the check-in card, the waist reminder card when due, and the weekly summary.
- **UI-2** A **Log** button on Progress opens the log form: date (today by default, 30 days back), weight, waist and steps. The weight field starts with the latest weight so a small change is quick. **\[ASSUMPTION\]**
- **UI-3** Today gets a small card with today's weight and steps (or **Log weight**), and the check-in suggestion card when there is one (PROG-04a). The full Today screen is milestone 7.
- **UI-4** The chart is drawn as SVG by the app, like the mock-up, with no chart library. It has a text label for screen readers that says the range, the first and latest 7-day average and the goal. **\[ASSUMPTION: the plan named Recharts; a hand-drawn SVG keeps the mock-up look and adds no dependency\]**

## End-to-end check

- **E2E-6** Playwright signs up a user, logs weights for the last 21 days (backdated, PROG-01b) that fall about 0.1% a week, logs food on no day, opens Progress, sees the chart, the tiles and the `LOG_FOOD_FIRST` check-in card. It runs at 390 px and 1280 px in the CI journey job.
- **E2E-7** A user whose weights fall more than 1% a week for 2 weeks sees the +100 kcal suggestion, accepts it, and sees the higher target on Today.
- **E2E-8** A user logs a waist on the log form and the waist reminder card goes away.

## Decisions for Petar

Petar approved all six on 30 Nov 2026.

1. The rules spec wins over the product spec in the four places at the top (weight range, food condition, data needed, no photos).
2. Until meal logging comes in milestone 6, a slow scale gives "Log food for a week first" instead of a 100 kcal cut, because the app cannot know what you ate. A too-fast loss can still raise calories. The other way is to skip the food check until milestone 6 and allow cuts from the scale and waist alone.
3. Steps are logged on the same form as weight and waist (moved here from milestone 4), with the 8,000 a day target.
4. When your 7-day average is 2 kg or more under your profile weight, the app updates the profile weight and the targets by itself and tells you (ADJ-6), instead of asking.
5. After you accept a change, the app waits two full weeks on the new target before it suggests another (CHK-5).
6. The diet break (ADJ-7) and progress photos are not in milestone 5.
