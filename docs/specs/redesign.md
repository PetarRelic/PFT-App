# Redesign spec: one home for everything

Dec 23, 2026 · @Petar Relic

The redesign moves existing features so that each has one home, in two steps. You use step 1 for a few days before step 2 is built. It follows the [approved screens](https://claude.ai/artifact/WcGk71ZTgWbGt7t477dhgS) and the nine points you approved in [Reorganizing the app](https://claude.ai/artifact/5mbiL9eodCe5kH1r6U9PK5). No code is written until you approve this spec.

## Decisions for Petar

The spec is written as if you take the recommended answer to each. Approving the spec accepts all four; comment on a row to change one.

| # | Question | Recommended | Other way |
| --- | --- | --- | --- |
| 1 | You have not trained yet and it is dinner time. What is on top of Today? | The workout with Start stays on top until it is done, then shrinks to one line under the meals | Dinner time always puts the meals first |
| 2 | The approved screens have no logo at the top. Where does it go? | It stays on login and the questionnaire, and moves to the bottom of Profile. The app icon does not change | Keep the logo bar on every screen, about 50 px less room for content |
| 3 | Your friends’ accounts have no AI logging. What do they see? | Only Scan and Search, no dead button | Describe is shown and says it is a paid feature |
| 4 | Where is your “Allow” for AI remembered? | On the phone, for your account. No database change, and each new phone asks once | In your account, which needs a database migration |

## What does not change

- **No feature is removed**, and no rule for calories, dinners, workouts or the check-in changes.
- **No database migration.** V10 stays free for kettlebell (M11).
- **The Workout screen** stays as it is. The Log button and the tab bar are not shown there.
- **Offline** works as before: Today opens from the last copy, and a workout can be logged.
- **No Android or iPhone app yet.** The web page for deleting an account, which Google asks for, comes with the Android app.

## Step 1: tidy up (points 1 to 5)

The five tabs stay as they are in this step: Today, Plan, Meals, Progress, Profile.

### ORG-1 Today follows the clock

- **ORG-1a Morning card.** From 04:00 to 12:00 Belgrade time, while neither sleep nor weight is logged for today, Today starts with one card: hours slept, morning weight, sleep quality 1 to 5, and one **Save**.
- **ORG-1b One Save.** Save sends every value I filled in, in one request, and keeps the day’s other values (LOG-6). With nothing filled in, Save is disabled. A wrong value saves nothing and shows its error at the field.
- **ORG-1c One line.** Once either value is logged, the card becomes one line at the bottom: “Slept 7.5 h, 92.4 kg” with **Edit**. A missing value is left out. After 12:00 with neither logged, the line says “Sleep and weight not logged” with **Add**. Both open the full log form, which also has waist and steps.
- **ORG-1d Order.** From the top: morning card, workout that is not done, calories, meals, finished workout or rest day, sleep and weight line, check-in, waist reminder. Unsent or unfinished workouts on this phone come right after the workout.
- **ORG-1e Back to the app.** When I return to the app after it was in the background, Today checks the date and time again. If the day changed, it loads the new day. If only the time changed, the cards update. Text I was typing stays, unless the day changed.

### ORG-2 One dinner answer

- **ORG-2a On Today.** When the dinner card would show today (DIN-10a: lunch eaten, or from the card time), the dinner row in Meals opens instead, with up to three sized dinners, each with its own add button, and **See all dinners**. The separate dinner card goes away.
- **ORG-2b On Meals.** The Dinner tab starts with the same dinners, under “Best for tonight”, or “Best for this day” on another date. All other dinners follow, without repeating those three.
- **ORG-2c Top-ups.** A dinner with a protein top-up shows it on its own line, and adding the dinner adds both. **Other top-up** is on the Dinner tab only.
- **ORG-2d Special cases.** A light dinner shows the light foods. At the calorie target, or when nothing fits, one line says so and **See all dinners** stays. With a dinner already planned, the Dinner tab shows it with **Show options anyway** (DIN-9), and Today shows the normal row.
- **ORG-2e No separate screen.** The Dinner suggestion screen and its button are removed.

### ORG-3 Log food comes first

- **ORG-3a At the top.** Meals starts with the day, then **Log food** with **Describe**, **Scan** and **Search** side by side. The dashed “Log other food” button goes away.
- **ORG-3b Straight there.** Each button opens its own sheet or screen with nothing else in it. The food goes to the meal chosen in the tabs below.
- **ORG-3c First time with AI.** The first tap on Describe asks for permission: what is sent, to whom, and what is never sent, with **Allow**, **Not now, search instead** and the privacy notice. Nothing is sent before Allow. It is asked once per account on each phone, also for accounts that already use AI logging.
- **ORG-3d Without AI logging.** An account without it sees only Scan and Search.

### ORG-4 Shorter workout card

- **ORG-4a Closed.** The card on Today shows the session name, number of exercises, minutes, the “+2.5 kg” badge and **Start**. **Show exercises** opens the list, and the card starts closed each time.
- **ORG-4b Done.** A finished workout is one line, “Upper body, done today”, with **Edit**. A rest day is one line with the next session.
- **ORG-4c Own workout.** **Log my own workout** stays on the card, or under the one-line version, until step 2.

### ORG-5 Profile in three groups

- **ORG-5a Groups.** My targets on top, then three lists: **My goal and body**, **App settings**, and **Account and privacy**. Each row shows its current value where it has one, and opens its own page with the same form as today.
- **ORG-5b My goal and body.** Goal and pace, Body data, Food I eat, Health, and Training until step 2.
- **ORG-5c App settings.** Language, Appearance, Step sync, Dinner ideas on Today (the time), and Install on this phone where the phone offers it.
- **ORG-5d Appearance.** Light, Dark or Same as phone. Same as phone follows the phone at once when it changes, and is the default for people who never chose. A choice made before stays.
- **ORG-5e Account and privacy.** My email, Download my data, Privacy and legal (privacy notice, disclaimer, sources), Log out, and Delete account on its own page with the same email check.
- **ORG-5f Calmer top.** Language and theme leave the top of the signed-in screens. Login and the questionnaire keep them, with the logo.

### ORG-6 Back goes one step back

- **ORG-6a Order.** The phone’s Back, the browser’s Back and the iPhone swipe do the same: close the open sheet, then leave the sub-page, then go to Today, then leave the app.
- **ORG-6b Workout.** Back on the Workout screen does what its own close button does. Nothing I logged is lost.
- **ORG-6c After login.** Back never returns to the login screen or to a finished questionnaire step while I am signed in.

## Step 2: one home for everything (points 6 to 9)

### ORG-7 Four tabs and the Log button

- **ORG-7a Tabs.** Today, Training, Food, Progress. In Serbian: Danas, Trening, Hrana, Napredak. Profile opens from an icon at the top right of each tab, and its Back returns to that tab.
- **ORG-7b Log button.** A round button floats just above the bar, bottom right, on the four tabs. It is not shown on sub-pages, in Profile or during a workout. Every tab has free space at the bottom, so the last row can scroll clear of it.
- **ORG-7c What it opens.** A sheet “What do you want to log?” with Describe, Scan and Search, then Sleep and weight, Waist, Steps and My own workout. Each row shows today’s value, or that it is missing.
- **ORG-7d Food from the Log button.** It goes to today, to the first meal that is still empty, and I can change the meal before saving.
- **ORG-7e Small forms.** Sleep and weight, Waist and Steps each open a short form for today that keeps the day’s other values (LOG-6). **Another day** opens the full log form with its 30 days. Edit and Add on Today’s sleep and weight line open the short form too.
- **ORG-7f One door.** The Log button on Progress and “Log my own workout” on Today and Training go away. Log food stays at the top of Food.
- **ORG-7g Offline.** Only My own workout can be used. The other rows say “Needs a connection”.

### ORG-8 Training

- **ORG-8a The week.** Today’s workout on top, then Monday to Sunday as rows that open to show the exercises. A missed session of the last 7 days can still be logged from its row, and a done one edited.
- **ORG-8b Training settings.** A page from the icon at the top and from **Change training days**. It holds my training days, session length, experience, gym equipment, Follow the app’s gym plan, Sound at end of rest, Keep screen on and Reset rest times. The approved screen leaves out session length, experience and equipment; they join the first card as rows.
- **ORG-8c Days together.** I choose how many days a week and which weekdays, and save them together. Save is disabled until the two match. Days that clash (GYM-06b) save nothing and name the clashing days.
- **ORG-8d Calorie target.** When a change in training days changes the target, the page says the new target, as Profile does now.

### ORG-9 Progress is only for looking

- **ORG-9a Contents.** Trend, tiles, check-in and weekly summary. No Log button of its own and no waist card.
- **ORG-9b Check-in on Today.** Only when the check-in waits for my answer, Today shows one line that opens it on Progress. Accept and Not now are on Progress only.
- **ORG-9c Waist reminder.** Only on Today, in one row with **Log**.

### ORG-10 One Saved page

- **ORG-10a Contents.** **Saved** at the top of Food opens one page with My foods, My meals and Day templates. The two old buttons go away.
- **ORG-10b Save a day.** Day templates has “Save this day as my training day” (or rest day), for the day I had open in Food. The button leaves the Food screen.

## Rules for every screen, data and API

- **ORG-11a Size.** Buttons, fields and rows that can be tapped are at least 48 px high, up from 44. The seven weekday buttons share one row, so they may be narrower than 48 but not lower.
- **ORG-11b Shared design values.** Colours, fonts, corners and spacing come from `design/tokens.json`, so the later Android and iPhone apps can use the same ones.
- **ORG-11c Still true.** Both languages, light and dark, WCAG AA contrast, 320 px width, 200% text, the speed limits and the 170 KB start bundle.
- **ORG-12a Step 1 needs no API change.** It uses the existing calls.
- **ORG-12b Step 2 changes one call.** Saving the training answers accepts an optional list of weekdays, and saves the number and the days together or not at all. Without the list it works as before. It is written into `contract/openapi.yaml` first.

## Tests

Each test is written before its code and starts with its ID. Existing tests for behaviour that moves are changed in the same step, not dropped.

| ID | Test name |
| --- | --- |
| ORG-1a | shows the morning card first from 04:00 to 12:00 until sleep or weight is logged |
| ORG-1b | saves sleep and weight in one request and keeps waist and steps |
| ORG-1b | saves nothing and shows the error when one value is out of range |
| ORG-1c | shrinks to one line, leaves out a missing value, and offers Add after 12:00 |
| ORG-1d | keeps an unfinished workout on top in the evening and moves it down once done |
| ORG-1e | loads the new day when the app comes back after midnight |
| ORG-1e | keeps typed text when the app comes back on the same day |
| ORG-2a | opens the dinner row with three sized dinners once lunch is eaten or from the card time |
| ORG-2b | shows the same dinners on Today and on the Dinner tab, and does not repeat them below |
| ORG-2c | adds the dinner and its top-up with one tap |
| ORG-2d | shows light foods, at target, nothing fits, and a planned dinner |
| ORG-2e | has no Dinner suggestion screen or button |
| ORG-3a | shows Describe, Scan and Search above the suggestions |
| ORG-3b | logs the food to the meal chosen in the tabs |
| ORG-3c | sends nothing to the AI before Allow, and asks once per account on this phone |
| ORG-3d | shows only Scan and Search without AI logging |
| ORG-4a | hides the exercises until Show exercises is tapped |
| ORG-4b | shows a finished workout and a rest day as one line |
| ORG-4c | keeps Log my own workout in every state of the card |
| ORG-5a to ORG-5c | opens every Profile row on its own page and shows its current value |
| ORG-5d | follows the phone’s theme at once, and keeps a choice made before |
| ORG-5e | deletes the account only from its own page, with the typed email |
| ORG-5f | has language and theme at the top on login and the questionnaire only |
| ORG-6a | closes the sheet, then the sub-page, then goes to Today, then leaves |
| ORG-6b | keeps the logged sets when Back leaves the workout |
| ORG-6c | does not go back to login while signed in |
| ORG-7a | shows four tabs, and Profile returns to the tab it was opened from |
| ORG-7b | shows the Log button on the four tabs only |
| ORG-7c | shows today’s value or that it is missing on each row |
| ORG-7d | puts food in the first empty meal and lets me change it |
| ORG-7e | saves waist alone and keeps the day’s other values |
| ORG-7f | has no other Log button on Today, Training or Progress |
| ORG-7g | allows only My own workout offline |
| ORG-8a | starts today, logs a missed session and edits a done one from the week |
| ORG-8b | has every training setting on one page and none in Profile |
| ORG-8c | saves the number of days and the weekdays together, or nothing on a clash |
| ORG-8d | says the new calorie target after a change of training days |
| ORG-9a, ORG-9c | shows the waist reminder on Today only |
| ORG-9b | shows one check-in line on Today only while it waits for an answer |
| ORG-10a | shows my foods, my meals and day templates on one Saved page |
| ORG-10b | saves the day that was open in Food as a template |
| ORG-11a | has no tap target lower than 48 px (Playwright, every screen, 390 px) |
| ORG-12b | refuses a clash without changing the number of days (API) |

Two new journeys run in the browser at 390 and 1280 px, with a fixed clock:

- **E2E-30, step 1.** In the morning a user saves sleep and weight with one Save. In the evening they add a dinner from Today, find the same dinners on Meals, describe a meal after Allow, change the appearance in Profile, and use Back all the way to Today.
- **E2E-31, step 2.** From the Log button a user logs waist and a food. They change the number of training days with their weekdays, open Saved, and return from Profile to the tab they came from.

The accessibility, speed and offline journeys (E2E-13, E2E-14, E2E-15) run on the new screens too.

## Older criteria this replaces

The older specs get a short note pointing here when each step is built.

| Older criterion | Replaced by |
| --- | --- |
| HOME-01d, exercises listed on the workout card | ORG-4 |
| HOME-01f and SLP-02a, separate weight and sleep cards | ORG-1 |
| HOME-01g, order of the other cards | ORG-1d, ORG-9 |
| DIN-10a and DIN-10c, dinner card and dinner screen | ORG-2 |
| UI-7 and UI-14, the Log other food button and Scan inside its sheet | ORG-3 |
| AIL-7, the line that says AI is a paid feature | ORG-3d |
| LOOK-1, LOOK-2 and UI-5, five tabs and the top switches | ORG-5f, ORG-7a |
| PRF-05a and PRF-05d, one long Profile | ORG-5 |
| BRAND-3, the logo at the top of every screen | ORG-5f |
| A11Y-6, 44 px targets | ORG-11a |
| GYM-06a, GYM-06c, GYM-07a, GYM-07g and TMR-9, where training is set and logged | ORG-7c, ORG-8 |
| PROG-04a and PROG-05b, check-in and waist cards on two screens | ORG-9 |
| UI-6 and UI-8, template button and the my meals menu | ORG-10 |

## Build notes, step 1

Built 23 Dec 2026. What the build made clear:

- The weight from the questionnaire is saved as the weight of the day of sign-up. So on that day Today shows the sleep and weight line and not the morning card (ORG-1c).
- When only the sleep quality is logged, the line says “Sleep quality 4” (ORG-1c).
- On Meals, the template button and the My foods and My meals buttons stay where they were until step 2 (ORG-10).
- When a described meal can’t be worked out, the search is not in the same sheet any more. Close it and tap **Search** (ORG-3b).
- After an update of the app, everyone with AI logging is asked for Allow once on each phone (ORG-3c).

## Build notes, step 2

Built 23 Dec 2026, right after step 1. What the build made clear:

- After saving from the Log button, “Saved” shows beside the button for 4 seconds, because the sheet is already closed. It hides on pages without the button, such as Training settings, which have their own Save (ORG-7e).
- The short forms change values but don’t remove them. To remove one, tap **Another day**; the form says so (ORG-7e).
- A food described from the Log button also goes to today’s first empty meal, unless the text names the meal (ORG-7d).
- The Log button is also hidden while a scan is open, and Profile can’t be opened offline (ORG-7b, ORG-7g).
- Training shows the workout card on top only while today’s workout is still to do. Once done, it is only a row in the week (ORG-8a).
- With the gym plan off, the week shows only logged workouts, without **Change training days** (ORG-8a).
- The API takes the weekdays as an optional `trainingDays` when training is saved. An app version without them works as before (ORG-12b).
- Food logging loads after the start, so the first load stays as small as in step 1.
- Back right after opening a page closes only that page, even before the browser's history has caught up (ORG-6a).
