# GYM: Gym plan and workout logging (milestone 4)

Milestone 4 of the [implementation plan](../plans/implementation-plan.md): a user who finished onboarding gets a weekly gym plan built from their training answers, sees today's session on Today, logs the weights and reps they did (also without a connection), and gets the next session's weights from the progression rules. It builds on the product spec stories GYM-01 to GYM-05 and NFR-03, and on the rules [SPL](rules/spl.md), [EXP](rules/exp.md) and [PRG](rules/prg.md).

Each criterion has its story ID plus a letter (for example `GYM-01a`), and every one gets a test with that ID before the code is written. The worked examples in SPL, EXP and PRG (SPL-a, EXP-c, PRG-f and so on) become tests with those names too. New criteria use the prefix CAT (exercise catalogue), WRK (workout log mechanics) or DAT and E2E as in milestone 3. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 30 Nov 2026 by Claude. Approved by Petar on 30 Nov 2026, with own workouts (GYM-07) added at his request.

## Where the rules spec and the product spec differ

The rules spec is newer and more exact, so it wins in these three places. The product spec stories are updated to point at the rules. **\[ASSUMPTION\]**

- **Split:** GYM-01 says full body for 2 to 3 days, upper/lower for 4 and push/pull/legs + upper/lower for 5. SPL-1 also depends on experience (for example intermediate 3 days is FB-A, FB-B, FB-C, advanced 3 days is push/pull/legs). SPL-1 is used.
- **Exercises per session:** GYM-01 says 4 to 7. EXP-4 says 3 to 8, from the session length. EXP-4 is used.
- **When to add weight:** GYM-04 says after 2 sessions in a row at the top of the range. PRG-1 says after 1 session at the top of the range with enough reps in reserve, and PRG-4 lowers the weight after 2 sessions below the range. PRG is used.

## What milestone 4 does not do yet

- **Step logging and cardio logging.** Today shows the 8,000 step target and the cardio day (EXP-6), but steps are logged with the other daily numbers in milestone 5 (progress). **\[ASSUMPTION\]**
- **Your gym's smallest weight step** (PRG-2, "user can set") comes later. Milestone 4 uses the PRG-2 increments. **\[ASSUMPTION\]**
- **Exercise how-to** (pictures, videos, cues). The catalogue has names in both languages only. **\[ASSUMPTION\]**
- **Opening the app with no connection at all** needs the installable PWA from milestone 7. In milestone 4 the app must be open when the connection drops, and entered sets survive a reload or a closed tab and sync later (WRK-4).
- **History and charts** of lifts come with progress in milestone 5. The log form shows the last result of each exercise (GYM-03e).

## Exercise catalogue (CAT)

- **CAT-1** The catalogue is a file in the repository, `api/domain/src/main/resources/catalogue/exercises.csv`, with about 45 gym exercises. Each row has a stable id (for example `barbell-back-squat`), the Serbian and English name, the SPL-4 movement slots it can fill, the primary muscle group and any secondary groups, compound or isolation, upper or lower body, and the equipment it needs (from PRF-03b; none for body-weight exercises). **\[ASSUMPTION: a file in the domain module rather than a database table, because it changes only with a new release\]**
- **CAT-2** Muscle groups are chest, back, shoulders, biceps, triceps, quads, hamstrings and glutes, calves and core.
- **CAT-3** A catalogue check runs in every build and fails when an id repeats, a name is missing in either language, a slot or equipment value is unknown, or a slot has no exercise that needs only dumbbells, a bench or nothing. That last check makes sure every slot can be filled in a small gym.
- **CAT-4** Each exercise fills one SPL-4 slot. Rows within a slot are in order of preference, the option that suits most users first (usually free weights, then cables and machines, then body weight). This order makes the plan deterministic (GYM-01c).

## Weekly plan (GYM-01, SPL, EXP)

**GYM-01 Generate a weekly plan.**

- **GYM-01a** Given my training days, session length, experience and equipment from onboarding, when I open the plan, then each training day has one session as in SPL-1 and SPL-2, and every SPL-a to SPL-c example passes.
- **GYM-01b** Each session lists its exercises in order, each with sets, rep range, target RIR and rest time (EXP-1 to EXP-3). The number of exercises follows EXP-4 (examples EXP-a to EXP-e), and is never more than the template has slots.
- **GYM-01c** The same answers and the same week always give the same plan, so it is worked out when asked and not stored (only the moved days and logs are stored). **\[ASSUMPTION\]**
- **GYM-01d** Exercise choice: each slot gets the first exercise in the catalogue order whose equipment I have. FB-B takes the second such exercise and FB-C the third, where they exist, so the full-body days differ. The full-body "vertical push or pull" slot is a vertical push in FB-A and FB-C and a vertical pull in FB-B. A session type that repeats in the week (for example Upper on Monday and Thursday) has the same exercises both times, so progression is quick to see. **\[ASSUMPTION\]**
- **GYM-01e** Given no exercise in the catalogue fits a slot with my equipment, then the slot is left out and the next slot moves up. With the CAT-3 check this happens only when I untick almost everything.
- **GYM-01f** Beginners on 5 or 6 days get cardio days in the order Upper, Lower, Cardio, Upper, Lower, Cardio over the chosen days. With the default days this gives SPL-b (cardio on Wednesday and Saturday). A cardio day is 30 minutes at an easy pace (EXP-6). **\[ASSUMPTION: this ordering matches SPL-b and keeps the SPL-3 limit of 2 lifting days in a row\]**
- **GYM-01g** Beginners on a 3-day week alternate FB-A, FB-B, FB-A and FB-B, FB-A, FB-B across weeks (SPL-1). Week 1 is the week in which I first created my plan, and weeks start on Monday. Editing my profile later moves the plan date used for my targets (PRF-05b) but not week 1, so week numbers and deload weeks stay where they were.
- **GYM-01h** Weekly volume (EXP-5) is checked for the major groups chest, back, shoulders, quads and hamstrings and glutes. While a group is below its range, one set is added to the first of its exercises in the week that has fewer than 5 sets. While a group is above, one set is taken from the last of its exercises that has more than 1 set. When a group is still outside its range, the plan carries `VOLUME_OUT_OF_RANGE` for that group, and the plan screen says in plain words that more days or longer sessions would help. **\[ASSUMPTION: the rules spec does not say which groups, how far to adjust, or when to stop; this is a narrower, testable version\]**
- **GYM-01i** Given I change my training answers in Profile, then the plan from the next day on follows the new answers, and logged workouts stay as they were. The "Regenerate my plans?" question from PRF-05 is not asked, because the plan is always worked out from the current answers. **\[ASSUMPTION\]**

**GYM-06 Move training days.** New story for SPL-3, which the product spec does not have yet. **\[ASSUMPTION\]**

- **GYM-06a** On the plan screen I can choose other weekdays for my training days (the same number of days as in my answers). The sessions keep their order and move to the chosen days. *(Replaced on 23 Dec 2026 by ORG-8b and ORG-8c, the weekdays are chosen in Training settings: [redesign.md](redesign.md).)*
- **GYM-06b** Given the new days break SPL-3 (the same muscle group on two days in a row, or a beginner lifting more than 2 days in a row), then nothing is saved and I see `SCHEDULE_CONFLICT` in plain words with the clashing days (example SPL-d). Sunday and the next Monday count as days in a row. Groups clash when the sessions share a muscle group: full body shares with every session, Upper with Push and Pull, Lower with Legs. **\[ASSUMPTION\]**
- **GYM-06c** The moved days are kept until I move them again or change the number of training days in Profile, which brings back the SPL-2 defaults. *(Replaced on 23 Dec 2026 by ORG-8c, the number of days and the weekdays are saved together: [redesign.md](redesign.md).)*

## Today's workout (GYM-02)

- **GYM-02a** Given today is a training day, when I open Today, then I see the session name, its exercises in order with sets, target reps and suggested weight, and a Start button.
- **GYM-02b** Given today is a rest day, then Today shows "Rest day" and the day and name of the next session.
- **GYM-02c** Given today is a cardio day, then Today shows "Cardio: 30 min easy pace" and the 8,000 step target.
- **GYM-02d** Given this week is a deload week (PRG-6), then the session shows "Deload week" with the lower sets, weights and the higher RIR.
- **GYM-02e** "Today" is the date in the Europe/Belgrade time zone for every user. **\[ASSUMPTION: all users are in Serbia for v1; a time zone per user can come later\]**
- **GYM-02f** Today keeps the calorie and macro card from milestone 3 below the workout.
- **GYM-02g** Given my training days and rest days have different calorie targets (MAC-9), the card leads with today's target, labelled "Today, training day" or "Today, rest day", and shows the weekly average under it as "Average per day". Today counts as a training day by the same rule as Meals: it has a planned session or a logged workout. Until today's plan has loaded, the card shows only the average. When both days have the same target, the card keeps one number, labelled "Daily calories". The onboarding summary (PRF-00e) has no "today", so it labels the number "Average per day" whenever the two days differ.

## Logging (GYM-03, PRG-7, WRK)

**GYM-03 Log a workout.**

- **GYM-03a** Given a session is open, the form is pre-filled with the planned exercises, sets, suggested weight and target reps (PRG-7). I change only what differed, and tap Finish; the workout is saved with the session's date.
- **GYM-03b** Given I skip an exercise, when I finish, then it is saved as skipped, not as zero, and it does not count for that exercise's progression.
- **GYM-03c** For each exercise I may give the RIR of the last set (0 to 5, optional). Without it PRG-1 checks reps only (example PRG-h).
- **GYM-03d** The first time an exercise comes up, there is no suggested weight. The weight field is empty with the hint "Choose a weight you can lift for N reps with 2 to 3 reps left" (N is the top of the range, the RIR is from EXP-1). From the second session on, the weight comes from PRG. **\[ASSUMPTION\]**
- **GYM-03e** Each exercise shows my last result, for example "Last time: 60 kg × 12, 12".
- **GYM-03f** Weight is 0 to 500 kg in steps of 0.25 kg; reps are 0 to 100 per set; a set with 0 reps counts as a set below the range. Body-weight exercises have no weight field.
- **GYM-03g** A session can be logged live, or afterwards for any day up to 7 days back: today and the 7 days before it (Petar, 30 Nov 2026). An older date is refused with `WORKOUT_INVALID`, rule `DATE_TOO_OLD`. A workout finished after the end of the session's next day is marked `LATE_LOG`, and still counts for progression like any other workout, in the order of its session date (decision 7). This replaces the rules spec's PRG-7 "late log is history only" and example PRG-i.
- **GYM-03h** A finished workout can be opened and corrected until the same limit, 7 days after its date; after that it is read-only (`WORKOUT_LOCKED`).
- **GYM-03i** Given a planned session in the last 7 days has no workout, when I open the Plan tab, then the day has a **Log it** button, also once the day shows as missed (after the end of the next day). Logging it marks the day done. **\[ASSUMPTION\]**

**WRK Log mechanics and offline (NFR-03).**

- **WRK-1** Each workout gets its id in the browser when I tap Start, and the server saves it with "create or replace" on that id, so sending the same workout twice never makes two. **\[ASSUMPTION\]**
- **WRK-2** Every set I enter is stored in the browser (IndexedDB) straight away, before anything is sent.
- **WRK-3** Given I lose the connection during a session, when I keep entering sets and tap Finish, then the workout is kept on the phone and marked "Saved on this phone, will sync".
- **WRK-4** Given an unsent workout, when the connection comes back, or when I open the app again with a connection, then it is sent without me doing anything, and the mark changes to "Saved". Closing the tab or reloading in between loses nothing.
- **WRK-5** Given the server refuses a workout (for example a session date in the future), then it stays on the phone with the reason shown, and I can correct or discard it.
- **WRK-6** Workouts belong to the user who logged them; another user's id gives `404` (NFR-04).
- **WRK-7** Given I changed something in a workout and did not tap Finish, when I tap Back, then the app asks **Keep for later** or **Discard** (closing the question stays in the workout). Keep for later leaves it on the phone and Today offers to continue or discard it; Discard removes it from the phone. When nothing was changed since the workout screen opened, Back just leaves and asks nothing. (Petar, 12 Dec 2026: an own workout he never finished stayed on Today as "Not finished yet".)
- **WRK-8** Given I started correcting a workout that is already saved (GYM-03h) and kept it for later, then Today shows it as **Changes not saved** with **Continue editing** and **Discard changes**, never as "Not finished yet". Discarding the changes leaves the saved workout exactly as it was.

## Progression and deload (GYM-04, PRG)

- **GYM-04a** The suggested weight and target reps for the next session follow PRG-1 to PRG-4, and the examples PRG-a to PRG-f pass.
- **GYM-04b** Increments follow PRG-2. Lowering a weight (PRG-4 and deload) rounds down to 2.5 kg for barbell and machine exercises and to 1 kg for dumbbell, cable and isolation exercises. **\[ASSUMPTION: 2.5 kg steps do not exist on most dumbbells and cable stacks\]**
- **GYM-04c** Body-weight exercises progress by reps only (PRG-3). When every set reaches the top of the range, the target stays at the top and the app suggests the harder exercise from the same slot. **\[ASSUMPTION\]**
- **GYM-04d** A short note explains each change in plain words: "+2.5 kg: you hit 10 reps on every set", "Same weight, aim for 1 more rep", "-10%: below 6 reps twice in a row".
- **GYM-04e** Stalls (PRG-5) and deload weeks (PRG-6) follow the rules, and example PRG-g passes. Week numbers count from week 1 as in GYM-01g, and after a deload week the 6-week count starts again.
- **GYM-04f** An exercise is stalled when each of its 3 latest counted sessions failed to beat the session before it (a higher weight, or the same weight and more reps in total). Only sessions after the last deload week count. **\[ASSUMPTION: PRG-5 does not say what it compares with\]**
- **GYM-04g** Workouts logged in a deload week are kept for history but do not drive PRG-1 to PRG-5, so the week after a deload starts from the last normal session. **\[ASSUMPTION\]**

## Swap an exercise (GYM-05)

- **GYM-05a** Given an exercise in a session, when I tap Swap, then I see the other exercises for the same slot that my equipment allows, in catalogue order.
- **GYM-05b** My choice replaces it for that session only; the plan for later sessions is unchanged.
- **GYM-05c** The swapped-in exercise gets its weight from its own history (GYM-03d when it has none).

## Own workouts (GYM-07)

New story (Petar, 30 Nov 2026): users who follow their own plan can use the app only to track what they did, without following the generated plan.

- **GYM-07a** On Today and on the Plan tab I can tap **Log my own workout** on any day, training day or not. It opens an empty Workout screen with today's date, which I can change to any of the 7 days before (GYM-03g). *(Replaced on 23 Dec 2026 by ORG-7c, my own workout is behind the Log button: [redesign.md](redesign.md).)*
- **GYM-07b** I add exercises one at a time, by searching the catalogue in my language, and I can reorder or remove them. Each exercise has sets with weight and reps as in GYM-03f, and the optional RIR for the last set.
- **GYM-07c** Given an exercise I need is not in the catalogue, I can add my own by name, with body weight yes or no. It is saved to my account and offered again next time. **\[ASSUMPTION\]**
- **GYM-07d** I can start an own workout as a copy of one of my earlier workouts (exercises and sets pre-filled with what I lifted then), so my own plan is quick to repeat. **\[ASSUMPTION: copying earlier workouts covers "my own plan" in milestone 4; saved named routines could come later\]**
- **GYM-07e** Own workouts use the same logging, deadline, offline sync and correction rules as planned ones (GYM-03b to GYM-03h, WRK-1 to WRK-6), and show "Last time" per exercise (GYM-03e).
- **GYM-07f** A catalogue exercise logged in an own workout counts in its history, so when it comes up in the generated plan, PRG uses those sessions too. My own exercises get no suggestions, only "Last time". **\[ASSUMPTION\]**
- **GYM-07g** In Profile, under Training, I can switch **Follow the app's gym plan** off (it is on by default). When it is off, Today and the Plan tab show no planned sessions, cardio days or deload notes, only **Log my own workout** and my logged workouts this week. Switching it back on brings back the plan from my training answers. **\[ASSUMPTION\]** *(Replaced on 23 Dec 2026 by ORG-8b, for the place of the switch, which is in Training settings: [redesign.md](redesign.md).)*
- **GYM-07h** An own workout logged on a planned training day does not replace the planned session; the planned one stays open until its deadline, and is then shown as missed. **\[ASSUMPTION\]**

## API and data

- **API-1** New endpoints, written into `contract/openapi.yaml` before the controllers: the week plan for a date, today's session, saving moved days, the swap options for a slot, saving a workout by id, and reading one workout. Exact paths are set in the contract after this spec is approved.
- **DAT-4** Flyway migration V2 adds `training_schedule` (moved days and the GYM-07g switch), `own_exercise` (GYM-07c) and `workout` (id from the browser, user, session date, session type or none for an own workout, finish time, late and deload flags). A workout's exercises and sets are one JSON column, so a workout is saved in a single statement and a half-saved workout cannot exist. Deleting a user deletes these rows too (DAT-2). **\[ASSUMPTION\]**
- **DAT-5** Deload weeks are worked out from the logged workouts, week by week from week 1, so they are not stored. Each workout stores whether it was logged in a deload week (GYM-04g). **\[ASSUMPTION\]**
- **DAT-8** Flyway migration V4 adds `profile.plan_start`, set once by Create my plan and never moved by a profile edit (GYM-01g). Profiles saved before it get the earlier of their plan date and their first logged workout, because edits may already have moved the plan date. **\[ASSUMPTION\]**

## Screens

The screens follow the approved [workout mock-up](https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F) at 390 px, in light and dark, in both languages (ONB-3, ONB-4 apply here too).

- **UI-1** Today shows the workout card (GYM-02) above the targets card.
- **UI-2** A new **Plan** tab shows Monday to Sunday with each day's session and a Move days control (GYM-06). A day can be opened to list its exercises with sets, target reps and suggested weight (GYM-01b). Earlier and later weeks can be shown too.
- **UI-3** The **Workout** screen shows one exercise card at a time with its sets as rows (weight, reps, done tick), Swap, Skip, the optional RIR for the last set, and Finish. The sync mark (WRK-3, WRK-4) is visible at the top. The done tick only helps me keep my place: the numbers in each row are what is saved. Leaving with Back follows WRK-7 and WRK-8. **\[ASSUMPTION\]**

## End-to-end check

- **E2E-3** Playwright signs up a beginner with 3 training days, moves the days so that today is a training day, opens today's session from Today, goes offline, logs every set and taps Finish, sees "Saved on this phone, will sync", goes online again, sees "Saved", reloads and sees the workout as done. It runs at 390 px and 1280 px in the CI journey job.
- **E2E-4** After that workout, the next session of the same type shows the new suggested weights from PRG.
- **E2E-5** A user logs an own workout dated 2 days back (GYM-03g) with one catalogue exercise and one own exercise, then starts a new own workout as a copy of it and sees both exercises pre-filled.

## Decisions for Petar

Petar approved these six points on 30 Nov 2026 and asked for own workouts (GYM-07). The rest of the assumptions above are technical defaults.

1. The rules spec wins over the product spec in the three places listed at the top (split, number of exercises, when to add weight).
2. The first time you do an exercise there is no suggested weight; you enter what you lifted, and suggestions start from the second time (GYM-03d).
3. A session type that repeats in a week uses the same exercises (Upper on Monday = Upper on Thursday); only the full-body days A, B and C differ (GYM-01d).
4. Offline in milestone 4 means sets are kept on the phone when the connection drops mid-workout and sync later; opening the app with no connection at all comes with the installable app in milestone 7.
5. "Today" and the "end of the next day" logging deadline use Serbian time for everyone (GYM-02e).
6. Steps, cardio logging, your own weight step and exercise how-to texts or videos come later, not in milestone 4.
7. Workouts can be logged up to 7 days back, and a late log counts for the next suggested weights (Petar, 30 Nov 2026).
