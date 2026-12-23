# Dinner suggestion: the dinner helper (milestone 9)

Dinner is the meal Petar finds hardest: by evening most of the day is eaten, and he has to find something that fits the calories left, closes the protein gap and, on low-carb days, keeps carbs down. This milestone adds a **Dinner suggestion** that works this out for him: up to 3 dinners with the portion already sized, plus a protein top-up when a dinner leaves protein open, added with one tap.

It copies rules DIN-1 to DIN-10 and the worked examples DIN-a to DIN-e from the v1.1 plan (`docs/plans/v1.1-feature-plan.md`, approved 1 Dec 2026, decision 7) and adjusts them to what is on `main` now (milestone 12, commit 63e9cf7). It follows the approved mock-up "Dinner suggestion" (light and dark).

Each criterion has an ID, and every one that code can prove gets a test with that ID before the code is written. Prefixes: **DIN** (dinner helper), and UI, E2E as in earlier milestones. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change. The decisions at the end need Petar's answer before coding starts.

Draft written 21 Dec 2026 by Claude. Approved by Petar on 21 Dec 2026, decisions 1 to 3 as recommended.

## What changed since the v1.1 plan

- **Order.** Petar chose on 21 Dec 2026 to build M9 now, before M13 AI food logging, because it needs no paid service and no Console setup. The new order is M9, M13, M10, M11, then the trainer feature.
- **No migration.** The plan said the dinner helper needs no tables. The only thing to keep is the time the Today card appears (DIN-10b). This spec keeps it on the phone, like the language and theme, so **M9 takes no migration number** and V8 stays with AI food logging (decision 1).
- **Top-up choice.** The plan picks the one food with the most protein per kcal. With Petar's filters that is always canned tuna (0.23 g protein per kcal), which is an odd thing to put next to every dinner. This spec keeps the rule for the first choice and lets me swap to the next two (DIN-6a, decision 2).
- **Top-up foods.** The plan named examples only. This spec lists the foods (DIN-6b, decision 3).
- **A Dinner suggestion screen.** The mock-up shows a full screen; the Today card is its short form (DIN-10).
- **E2E-19** keeps its number (free on `main`).

## What this milestone does not do

- **No AI.** Everything is worked out by fixed rules, like meal suggestions (SUG-7). Nothing is stored.
- **No new foods or recipes.** It uses the milestone 6 catalogue, recipes and my meals. My foods (M12) are not suggested, like in SUG-3.
- **No reminders.** The card appears when Today is opened; a push reminder is in the backlog (installable app reminders).
- **No other meals.** Only dinner. A "lunch helper" could reuse the same code later.

## How it works

1. After lunch is marked eaten (or from 18:00), Today shows a **Dinner suggestion** card while the dinner slot is empty: what is left, the best dinner, **Add** and **See more dinners**.
2. **See more dinners** (or the **Dinner suggestion** button on the Meals dinner tab) opens the Dinner suggestion screen: what is left for dinner, then up to 3 dinners, each with its portion, kcal, protein and carbs, and a top-up line when one is added.
3. **Add** plans the dinner (and its top-up) in the dinner slot. The screen says "Dinner planned. You can still change it on Meals." and the card leaves Today.

## The rules (DIN-1 to DIN-10)

- **DIN-1 What is left.** Left kcal, protein and carbs = the day's targets (SUG-2) minus every planned and eaten entry of the day **outside the dinner slot**. So snacks planned for later count, and an existing dinner does not.
- **DIN-2 Candidates.** Recipes and my meals with the dinner meal type that pass the user's filters (PRF-04g, PRF-04h; my meals as MEAL-09b).
- **DIN-3 Portion.** Each candidate gets the largest portion from 0.5 to 1.5 servings, in steps of 0.25, whose kcal is at most the kcal left. For a low-carb user the portion's carbs must also be at most the carbs left. A candidate with no such portion is left out, except DIN-5. (1.5, not MEAL-4's 2.0, as the top, because a double dinner looks odd as a suggestion; approved 1 Dec 2026.)
- **DIN-4 Order.** By protein covered (the portion's protein, capped at the protein left), highest first; then by kcal of the portion, highest first (a fuller dinner); then by name. Top 3 are shown.
- **DIN-5 Low carb.** For a low-carb user, a dinner that fits by kcal but has no portion within the carbs left is listed after all that fit, at its kcal-only portion, tagged "+N g carbs" (as SUG-5). Such a dinner gets no top-up. **\[ASSUMPTION: the plan's DIN-b says "no carbs left, no top-up"; written as a rule so a carb-free top-up such as tuna is not added to a dinner already over the carbs\]**
- **DIN-6 Protein top-up.** When a shown dinner leaves more than 10 g of the protein gap open and at least 50 kcal unused, the helper adds a top-up food: from the top-up foods (DIN-6b) that pass the filters, the one with the most protein per kcal. Grams = the smallest of: grams that close the gap, grams that fit the kcal left, and for low-carb users grams that fit the carbs left (a food with 0 g carbs is not limited by carbs); rounded down to 10 g; shown only when 50 g or more. The order from DIN-4 does not change.
- **DIN-6a Swap the top-up.** Each top-up comes with up to 2 alternatives. The top-up and its alternatives are the first 3 top-up foods, by protein per kcal, whose DIN-6 grams are 50 g or more. **Other top-up** on the dinner swaps to the next one, and after the last back to the first. **Add** adds the top-up shown. **\[ASSUMPTION, decision 2\]**
- **DIN-6b Top-up foods.** These catalogue foods are top-ups, kept in a list next to the catalogue (`catalogue/top-ups.csv`), filtered by diet, allergies and dislikes like recipes (MEAL-8, MEAL-11, MEAL-12): posni sir (`cottage-cheese`), zrnasti sir 1% (`cottage-cheese-1`), grčki jogurt, posni (`greek-yogurt`), ćureća šunka (`turkey-ham`), tunjevina u vodi (`tuna-water`) and jaje (`egg`). **\[ASSUMPTION, decision 3\]** With Petar's filters (fish disliked, canned tuna allowed) the order is tuna, posni sir, ćureća šunka, grčki jogurt, zrnasti sir, jaje.
- **DIN-7 Light dinner.** When less than 250 kcal are left, no main dinners are suggested; the helper shows up to 3 top-up foods alone, each sized by DIN-6 (at most 300 g), ordered by protein. (Approved 1 Dec 2026.)
- **DIN-7a Nothing fits.** When 250 kcal or more are left but no dinner fits (DIN-3, DIN-5), the helper shows the light dinner list (DIN-7) instead. When that list is empty too (no top-up reaches 50 g), the helper shows `NOTHING_FITS`: "No dinner fits what is left today. See all dinners on Meals." with a link to the Meals dinner tab. **\[ASSUMPTION\]**
- **DIN-8 At target.** When 0 kcal or less are left, the helper shows `AT_TARGET` ("You have reached today's calories") and no suggestions.
- **DIN-9 Add.** **Add** plans the dinner at its portion and the top-up as a second entry in grams, both in the dinner slot, planned (not eaten) (DAY-1). When the dinner slot already has an entry, the screen says "Dinner planned" and offers **Show options anyway**, which shows the list worked out by DIN-1 (the existing dinner does not count).
- **DIN-10 Where.** In the app the feature is called **Dinner suggestion** (Petar, 1 Dec 2026). It is shown in two places:
  - **DIN-10a Today card.** A card on Today, between the calories ring and the workout, while the dinner slot is empty and the day is today. It shows once **lunch is eaten** (the lunch slot has at least one entry and all of them are marked eaten), or from the **card time** at the latest. It shows the kcal and protein left, the first dinner (or the first top-up for a light dinner) with **Add**, and **See more dinners**. With `AT_TARGET` or `NOTHING_FITS` the card is not shown. Offline (PWA-5) it is not shown. **\[ASSUMPTION: card layout; the mock-up shows only the screen\]** *(Replaced on 23 Dec 2026 by ORG-2a, the dinner row on Today opens instead of a card: [redesign.md](redesign.md).)*
  - **DIN-10b Card time.** The card time is 18:00 Belgrade time by default. In Profile, in the Food section, **Dinner suggestion from** lets me pick a time from 12:00 to 23:00 in 30-minute steps. It is saved on this phone (decision 1).
  - **DIN-10c Dinner suggestion screen.** As in the mock-up: back to where I came from, title "Dinner suggestion" with the state of lunch and the date, a dark box "Left for dinner" with kcal, protein and carbs (carbs marked "low carb" for low-carb users), a line "Best 3 for what is left, most protein first.", the dinners, and **See all dinners** (Meals dinner tab). It opens from the Today card and from a **Dinner suggestion** button on the Meals dinner tab, on the day shown there (any day of the DAY-3 window). *(Replaced on 23 Dec 2026 by ORG-2b and ORG-2e, the Dinner tab starts with the best dinners and there is no separate screen: [redesign.md](redesign.md).)*
  - **DIN-10d Worked out when asked.** Nothing is stored; the same day, answers and catalogue always give the same list (SUG-7).

## Worked examples (DIN-a to DIN-e)

Made-up sample foods (per serving, kcal = 4P + 9F + 4C): D1 grilled chicken with vegetables 390 kcal, P 48, F 14, C 18 · D2 beef goulash with mash 562 kcal, P 36, F 22, C 55 · D3 turkey pasta 540 kcal, P 40, F 12, C 68 · D4 cauliflower, cheese and egg bake 428 kcal, P 30, F 28, C 14 · top-ups per 100 g: T1 posni sir 81 kcal, P 14, F 1, C 4 · T2 Greek yogurt 70 kcal, P 9, F 2, C 4. Values are computed unrounded and shown rounded half away from zero.

| Case | Left today | Expected helper |
| --- | --- | --- |
| DIN-a | Balanced: 700 kcal, 60 g protein | 1. D1 × 1.5: 585 kcal, 72 g P · 2. D3 × 1.25: 675 kcal, 50 g P (gap 10 g, no top-up) · 3. D4 × 1.5: 642 kcal, 45 g P, + 70 g T1 (57 kcal, 10 g P), together 699 kcal, 55 g P. D2 (562 kcal, 36 g P) is 4th and not shown |
| DIN-b | Low carb, rest day: 650 kcal, 75 g protein, 25 g carbs | 1. D1 × 1.25 (1.5 would be 27 g carbs): 488 kcal, 60 g P, 23 g C, + 60 g T1 (limited by carbs left), together 536 kcal, 68 g P, 25 g C · 2. D4 × 1.5: 642 kcal, 45 g P, 21 g C (8 kcal unused, no top-up) · 3. D3 × 1.0: 540 kcal, 40 g P, "+43 g carbs" (no top-up, DIN-5). D2 is 4th |
| DIN-c | Balanced: 200 kcal, 30 g protein | Light dinner (DIN-7): T1 210 g, 170 kcal, 29 g P · T2 280 g, 196 kcal, 25 g P |
| DIN-d | −40 kcal | `AT_TARGET`, no suggestions |
| DIN-e | Dinner slot already has D2 | "Dinner planned"; Show options anyway gives the list worked out without D2 (DIN-1) |

DIN-a check: D4 top-up grams = min(15 g gap ÷ 14 × 100 = 107, 58 kcal ÷ 81 × 100 = 71.6) = 71.6, rounded down to 70 g. DIN-b check: D1 top-up = min(107, 200.6, 2.5 g carbs left ÷ 4 × 100 = 62.5) = 62.5, rounded down to 60 g.

New examples for the rules added here:

| Case | Situation | Expected |
| --- | --- | --- |
| DIN-f | As DIN-a, top-ups T1 and T2 | D4's top-up is T1 70 g; its alternative is T2: min(15 ÷ 9 × 100 = 166.7, 58 ÷ 70 × 100 = 82.9) = 82.9, rounded down to 80 g (56 kcal, 7 g P). **Other top-up** shows T2, a second press T1 again |
| DIN-g | Balanced, 260 kcal and 0 g protein left; the smallest dinner portion is 280 kcal | No dinner fits; top-ups need 0 g to close the gap, so none reaches 50 g: `NOTHING_FITS` |
| DIN-h | Lunch slot has 2 entries, one eaten, it is 16:30, card time 18:00 | No card. At 18:00 the card shows. With both lunch entries eaten at 16:30 the card shows at once |
| DIN-i | Dinner slot has an entry | No Today card, whatever the time |

## API

`GET /api/meals/days/{date}/dinner-suggestion` (logged in; `date` inside the DAY-3 window, 7 days back to 7 days ahead, as suggestions, else 422 `MEAL_INVALID` with `DATE_OUT_OF_RANGE`). Written into `contract/openapi.yaml` before the controller.

```json
{
  "status": "SUGGESTIONS",
  "dinnerPlanned": false,
  "lowCarb": true,
  "left": { "kcal": 650, "proteinG": 75, "carbsG": 25 },
  "dinners": [
    {
      "kind": "RECIPE", "id": "d1", "nameSr": "…", "nameEn": "…", "servings": 1.25,
      "nutrients": { "kcal": 487.5, "proteinG": 60, "fatG": 17.5, "carbsG": 22.5, "fiberG": 0 },
      "carbsOver": 0,
      "topUps": [ { "foodId": "cottage-cheese", "nameSr": "Posni sir", "nameEn": "…", "grams": 60, "nutrients": { … } } ]
    }
  ],
  "light": []
}
```

- `status` is `SUGGESTIONS` (with `dinners`), `LIGHT` (DIN-7: with `light`, the top-up foods alone), `AT_TARGET` or `NOTHING_FITS` (both lists empty).
- `topUps` is the top-up and its alternatives in order (DIN-6a), empty when there is none.
- `kind` is `RECIPE` or `MY_MEAL`, and top-ups are added as `FOOD` in grams, the values the add entry call takes, so **Add** uses the existing `POST /api/meals/days/{date}/entries` (twice when there is a top-up). No new write endpoint.

## Tests and E2E

- Domain: one test per DIN rule and per worked example DIN-a to DIN-i (DIN-h and DIN-i in the web tests), with the sample foods above.
- Application and REST: the endpoint with a real user, filters and a dinner slot entry (DIN-1, DIN-e), and the 422 for a date outside the DAY-3 window.
- Web: the Today card rules (DIN-10a, DIN-h, DIN-i, offline), the card time setting (DIN-10b), the screen (DIN-10c), Add with and without a top-up (DIN-9), Other top-up (DIN-6a), in English and Serbian. Accessibility as earlier screens (labels on Add buttons, 44 px targets).
- **E2E-19** Playwright: a low-carb user plans breakfast and logs lunch as eaten (50 g olive oil, so the protein gap is large on any day), opens Today, sees the dinner card, opens the Dinner suggestion screen, adds a dinner with its top-up, and sees two dinner entries and the kcal left update on Meals. Written so it passes on any weekday (training or rest day) and at any time of day, after the weekday CI failures fixed on 12 Dec 2026.

## Decisions for Petar

1. **Where the card time is saved.**
   - **A. On this phone (recommended).** Like language and theme. No database change, so V8 stays with AI logging and nothing is renumbered. If you use two phones, you set it on each.
   - B. In your account. Works on every device, but needs a migration: M9 would take V8 and AI logging, kettlebell and trainer move to V9 to V12 in their specs.
2. **The protein top-up.**
   - **A. Best one plus Other top-up to swap between the best 3 (recommended).** For you the first is usually canned tuna; one tap gives posni sir or ćureća šunka.
   - B. Only the best one, as the plan says.
3. **Top-up foods (DIN-6b):** posni sir, zrnasti sir 1%, grčki jogurt posni, ćureća šunka, tunjevina u vodi, jaje. Add or remove any? (Recommended: as listed. Belance (egg white) and the protein powder are left out because they are not things you put next to a dinner.)
