# MEAL: Meal suggestions

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

**Meal suggestions, not a fixed plan.** The app suggests meals with their calories and nutrients, and the user combines whatever they like. The app only checks that the day stays inside the deficit window.

- **MEAL-1 Meal data.** Every meal has a name, ingredients (each with a category such as fish, pork, dairy), slot types (breakfast, lunch, dinner, snack), portion, kcal, protein, fat, carbs, fiber and tags (for example vegetarian). Stated kcal must be within 5% of 4×protein + 9×fat + 4×carbs, or the meal is rejected with `MACRO_MISMATCH`.
- **MEAL-2 Slot suggestions.** For a slot, show up to 5 meals whose kcal is within ±20% of the slot budget (MAC-6), sorted by protein per 100 kcal, highest first.
- **MEAL-3 Free combining.** The user picks any meals for the day, in any slot. The app shows running totals and what remains of kcal, protein, fat and carbs.
- **MEAL-4 Portions.** A meal can be scaled from 0.5× to 2.0× in 0.25 steps; all nutrients scale linearly.
- **MEAL-5 Day status.** The deficit window is max(floor, target − 300) to target kcal. Status is `IN_WINDOW`, `ROOM_LEFT` (under the window, shows kcal left), `OVER_TARGET` (shows kcal over) or `UNDER_FLOOR` (below the CAL-4 floor). Protein under 90% of target adds `LOW_PROTEIN` with grams missing.
- **MEAL-6 Fill-up suggestions.** When kcal remain, suggest meals or snacks that fit in the remaining kcal, sorted by protein per 100 kcal.
- Day totals show whole kcal and grams, rounded half away from zero.

**Sample meal library used by the test cases** (made-up test data, not nutrition facts)

| ID | Meal | kcal | Protein (g) | Fat (g) | Carbs (g) |
| --- | --- | --- | --- | --- | --- |
| M1 | Ovsene pahuljice sa kiselim mlekom i šljivama (oats, yogurt, plums) | 372 | 30 | 8 | 45 |
| M2 | Pileći file sa pirinčem i povrćem (chicken breast, rice, vegetables) | 595 | 45 | 15 | 70 |
| M3 | Salata od tunjevine sa krompirom i jajetom (canned tuna, potatoes, egg) | 585 | 40 | 25 | 50 |
| M4 | Posni sir sa jabukom i medom (low-fat cottage cheese, apple, honey) | 267 | 30 | 3 | 30 |
| M5 | Pljeskavica u lepinji (grilled patty in flatbread) | 618 | 24 | 26 | 72 |

| Case | Profile and target | Meals picked | Expected |
| --- | --- | --- | --- |
| MEAL-a | CAL-A, 2210 kcal, 162 g protein (window 1910 to 2210) | M1, M2, M3, M4 | 1819 kcal, `ROOM_LEFT` 391 kcal; 145 g protein, `LOW_PROTEIN` 17 g |
| MEAL-b | CAL-A | M1, M2 ×1.5, M3, M4 | 2117 kcal, `IN_WINDOW`, 94 kcal left; 168 g protein |
| MEAL-c | CAL-A | M1, M2, M3, M4, M5 | 2437 kcal, `OVER_TARGET` by 227 kcal |
| MEAL-d | CAL-B, 1580 kcal, floor 1200 | M3, M4 | 852 kcal, `UNDER_FLOOR` |
| MEAL-e | CAL-A, slot budget 552.5 kcal (442 to 663) | suggest for a slot | M2, M3, M5 (M1 and M4 are too small) |
| MEAL-f | MEAL-a day, 391 kcal left | fill-up | M4, then M1 |

MEAL-7 Local library. The v1 library holds about 150 foods and 40 to 50 recipes, all made from ingredients sold in ordinary Serbian supermarkets and markets. Meal names show in Serbian with an English description. Where the nutrient data comes from is a separate spec.

**MEAL-8 Disliked foods.** During setup the user can list foods to skip, as ingredients (canned tuna) or categories (fish), plus exceptions to a category. A meal is left out of suggestions (MEAL-2, MEAL-6) when any ingredient matches a disliked ingredient or category, unless that ingredient is an exception. A named ingredient beats its category. The user can still log a skipped meal by hand.

| Case | Dislikes | Exceptions | Expected slot suggestion (MEAL-e input) |
| --- | --- | --- | --- |
| MEAL-g | fish | canned tuna | M2, M3, M5 (tuna is allowed) |
| MEAL-h | fish | none | M2, M5 (M3 skipped) |
| MEAL-i | canned tuna | none | M2, M5 (M3 skipped) |
| MEAL-j | none | none | M2, M3, M5 |

**MEAL-9 My meals.** The user can save their own meals by entering ingredients and grams from the food library; kcal and macros are computed from the library. Saved meals carry the tag `mine` and come first in MEAL-2 and MEAL-6 suggestions when they fit.

**MEAL-10 Day templates.** The user can save a usual day for training days and one for rest days (for example a fixed breakfast and lunch). The app pre-fills those meals each day and suggests options for the open slots (usually dinner) from what remains, using MEAL-6.

| Case | Setup | Expected |
| --- | --- | --- |
| MEAL-k | CAL-A balanced, template has M1 and M2 (967 kcal, 75 g protein), dinner open | 1243 kcal and 87 g protein left; dinner suggestions by MEAL-6, all fit under 1243 kcal: M4, M1, M2, M3, M5 (protein per 100 kcal, highest first) |
| MEAL-l | User saves a meal of 100 g chicken breast and 50 g dry rice | kcal and macros equal the sum of those library foods scaled by grams; tagged `mine` |

**MEAL-11 Diet type.** The user picks one: `omnivore` (default) or `vegetarian` (no meat or fish; eggs and dairy allowed). Meals that break the diet type are left out of all suggestions.

**MEAL-12 Allergies and intolerances.** The user can tick lactose, gluten, eggs, nuts, fish, shellfish, soy or sesame. Every library food carries its allergen tags. Meals with a ticked allergen are left out of all suggestions, and MEAL-8 exceptions never override an allergy. If the user logs such a meal by hand, it is saved with `ALLERGEN_WARNING`.

**MEAL-13 No match.** When filters leave nothing for a slot, the list is empty with `NO_MATCH`, and the app offers the closest meals by kcal that pass the filters.

Sample meal tags: M1 dairy, gluten (oats); M2 meat; M3 fish, eggs; M4 dairy; M5 meat, gluten.

| Case | Filters | Expected (MEAL-e slot, 442 to 663 kcal) |
| --- | --- | --- |
| MEAL-m | vegetarian | empty, `NO_MATCH`; closest: M1 (372 kcal) |
| MEAL-n | lactose | M2, M3, M5 |
| MEAL-o | gluten | M2, M3 |
| MEAL-p | fish allergy plus MEAL-8 exception for canned tuna | M2, M5 (allergy wins over exception) |
| MEAL-q | lactose, user logs M4 by hand | saved, `ALLERGEN_WARNING` |
