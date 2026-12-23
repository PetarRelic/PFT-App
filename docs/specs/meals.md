# MEAL: Food and meals (milestone 6)

Milestone 6 of the [implementation plan](../plans/implementation-plan.md): the app gets a food catalogue of about 150 local foods and about 47 recipes, suggests meals with their calories and macros for each meal of the day, lets the user combine them freely into a day, mark what they ate, log any other food by grams, save their own meals and a usual training day and rest day. Logged food then feeds the weekly check-in, so a slow week can lead to a real 100 kcal cut instead of "Log food for a week first". It builds on the product spec stories MEAL-01 to MEAL-04 and PRF-04, and on the rules [MEAL](rules/meal.md) and [MAC](rules/mac.md).

Each criterion has its story ID plus a letter (for example `MEAL-02a`), and every one gets a test with that ID before the code is written. The worked examples MEAL-a to MEAL-q become tests with those names too, using the made-up sample library M1 to M5 from the rules spec. New criteria use the prefix FOOD (food catalogue), RCP (recipes), SUG (suggestion mechanics), DAY (day builder and log), and DAT, API, UI and E2E as in milestones 3 to 5. Items marked **\[ASSUMPTION\]** are Claude's choices for Petar to confirm or change.

Draft written 30 Nov 2026 by Claude. Approved by Petar on 30 Nov 2026, as written.

## Where the rules spec and the product spec differ

As in milestones 4 and 5, the rules spec wins, and the product spec stories are updated to point at the rules. **\[ASSUMPTION\]**

- **Deficit window:** MEAL-02d says target minus 10% up to target. MEAL-5 says max(floor, target − 300) up to target. MEAL-5 is used.
- **Macro split:** MEAL-01a says fat 25% and carbs fill the rest. MAC-8 to MAC-10 add the low-carb style and the training-day shift, which Petar chose. MAC is used, so a low-carb user sees different numbers on training and rest days.
- **Suggestion lists:** MEAL-02 shows suggestions per meal type with "Fits" or "+N kcal over". MEAL-2 and MEAL-6 pick up to 5 by kcal and protein. Both are used: the top 5 come from the rules, and "Show all" lists every meal of that type with the Fits or over tag (SUG-4).

## What milestone 6 does not do yet

- **Barcode scanning and Open Food Facts** stay in the Later column (plan, G0-1).
- **Shopping lists, meal prep for several days and recipe photos** are not in v1. **\[ASSUMPTION\]**
- **Water and fiber logging.** Targets show (MAC-7), but only kcal, protein, fat and carbs are logged. **\[ASSUMPTION\]**
- **The full Today screen** is milestone 7. Today gets a small meals card (UI-9).
- **Diet break (ADJ-7)** stays for later, as in milestone 5.

## Food catalogue (FOOD)

- **FOOD-1** The catalogue is a file in the repository, `api/domain/src/main/resources/catalogue/foods.csv`, like the exercise catalogue (CAT-1). About 150 foods sold in ordinary Serbian supermarkets and markets. Each row has a stable id (for example `chicken-breast-raw`), the Serbian and English name, a group, per 100 g kcal, protein, fat, carbs and fiber, allergen tags, an optional household unit (for example `jaje|egg|55` for one egg of 55 g, `kriška|slice|30`), a `source` and a `sourceId`. **\[ASSUMPTION: a file, not a database table, because it changes only with a release\]**
- **FOOD-2** Groups: the ten dislike groups from onboarding (fish, seafood, red meat, pork, poultry, offal, mushrooms, dairy, eggs, legumes) plus grains and bread, vegetables, fruit, nuts and seeds, fats and oils, sweets and sauces, and other. Every food has exactly one group. Canned tuna is in fish. **\[ASSUMPTION\]**
- **FOOD-3** Sources: `usda:<FDC id>` for raw and basic foods from USDA FoodData Central (Foundation Foods or SR Legacy, CC0), and `label:<brand or typical>` for local packaged products (mladi sir, kajmak, ajvar, tortilla, pavlaka, kiselo mleko, ćureća šunka and similar). See decision 4. The app's About screen credits USDA FoodData Central. **\[ASSUMPTION\]**
- **FOOD-4** A catalogue check runs in every build (plan G0-1) and fails when an id repeats, a name is missing in either language, a group or allergen is unknown, a food has no source, a value is negative or protein + fat + carbs + fiber is over 100 g, or 4 × protein + 4 × carbs + 9 × fat + 2 × fiber is more than 15% off the stated kcal (foods under 50 kcal per 100 g: more than 10 kcal off). Carbs are stored without fiber, as on Serbian (EU) labels. **\[Changed during the build, 30 Nov 2026: the plan said 10%, but USDA works out kcal with food-specific factors, so 12 real USDA foods such as raspberries and ketchup were 11 to 14% off. Cocoa and vinegar were left out of the catalogue.\]**
- **FOOD-5** Allergen tags (MEAL-12) follow the food: dairy carries lactose (except foods marked lactose-free), wheat, rye, barley and normal oats carry gluten, eggs carry eggs, and so on. A food can carry several.
- **FOOD-6** Search: typing 2 or more letters finds foods whose Serbian or English name contains the words in any order, ignoring case and Serbian accents, so `cevapi` finds `ćevapi` and `sir mladi` finds `mladi sir`. Up to 20 results, names that start with the search first. **\[ASSUMPTION\]**

## Recipes (RCP, MEAL-04)

- **RCP-1** Recipes are a second file, `catalogue/recipes.csv`: id, Serbian and English name, the meal types it suits (breakfast, lunch, dinner, snack; one or more), servings, prep time in minutes, ingredients as catalogue food id and grams for the whole recipe, and steps in both languages. About 47 recipes; the proposed list is at the end of this spec.
- **RCP-2** Recipe nutrition is never typed in: kcal, protein, fat, carbs and fiber per serving are the sum of the ingredients scaled by grams, divided by servings (plan G0-1, MEAL-l). Shown rounded half away from zero.
- **RCP-3** The recipe check runs in every build and fails when a recipe uses an unknown food, has no ingredients or steps, has a name or step missing in either language, has no meal type, or one serving is under 100 kcal or over 1,200 kcal. **\[ASSUMPTION: replaces the MEAL-1 5% `MACRO_MISMATCH` check, which only makes sense for typed-in values; computed values follow FOOD-4 instead\]**
- **RCP-4** A recipe's diet and allergen tags come from its ingredients: it is vegetarian when no ingredient is in fish, seafood, red meat, pork, poultry or offal (MEAL-11), and it carries every allergen of every ingredient (MEAL-12).
- **MEAL-04a** Given a recipe, when I open it, then I see its names, prep time, ingredients with grams for one serving (and for all servings), the steps, and kcal, protein, fat, carbs and fiber per serving.
- **RCP-5** Recipes favour high protein and simple cooking: at least 20 g protein per serving for breakfast, lunch and dinner, at most 45 minutes for most of them, and most main meals between 400 and 650 kcal, so they fit a 4-meal day of 1,600 to 2,600 kcal. **\[ASSUMPTION\]**

## Food preferences: dislikes and exceptions (PRF-04)

Milestone 3 asked for diet type, allergies and disliked groups. Milestone 6 adds single foods and exceptions, as decided then.

- **PRF-04e** On the food step of onboarding and in Profile, I can add disliked single foods by searching the catalogue (FOOD-6), for example `hake` without disliking all fish.
- **PRF-04f** For each disliked group I can add exceptions: foods of that group I do eat, picked by search inside the group, for example fish with canned tuna as the exception.
- **PRF-04g** Filtering follows MEAL-8: a recipe is left out when any ingredient is a disliked food, or is in a disliked group and is not an exception. A named food beats its group. Examples MEAL-g to MEAL-j pass, and with the real catalogue, fish disliked with canned tuna allowed shows the tuna salad and hides hake with chard (plan's milestone 6 check).
- **PRF-04h** Diet type and allergies filter as in MEAL-11 and MEAL-12. Exceptions never override an allergy or the vegetarian diet (MEAL-p). **\[ASSUMPTION: an exception for canned tuna does not make tuna vegetarian\]**
- **PRF-04i** Users who finished onboarding before milestone 6 keep their answers, with no single dislikes and no exceptions. Existing accounts are not sent back to onboarding.
- **PRF-04j** The Meals screen says what is filtered in one line, for example "Filtered for you: no fish except canned tuna, no lactose", as in the mock-up.

## Suggestions (MEAL-02, MEAL-2, MEAL-6, MEAL-13, SUG)

- **SUG-1** Meal types are breakfast, lunch, dinner and snack. The number of meals a day from onboarding (3 to 5, MAC-6) sets the day's slots: 3 is breakfast, lunch, dinner; 4 adds one snack; 5 adds two snacks. **\[ASSUMPTION\]**
- **SUG-2** The day's targets are the milestone 5 targets (CAL plus accepted changes), split by MAC for that day: a low-carb user gets the training-day or rest-day numbers (MAC-8 to MAC-10), using the gym plan of that week with moved days (milestone 4). Balanced users get the same numbers every day.
- **SUG-3** Suggestions for a meal type, up to 5, from the meals of that type that pass the filters (PRF-04g, PRF-04h):
  - when the day is still empty, breakfast, lunch and dinner use MEAL-2: kcal within ±20% of the slot budget (day kcal ÷ meals a day), highest protein per 100 kcal first (MEAL-e);
  - once anything is planned or eaten that day, they use MEAL-6: kcal at most what is left, highest protein per 100 kcal first (MEAL-f, MEAL-k);
  - snacks always use MEAL-6, because a snack never fits an even share of the day. **\[ASSUMPTION\]**
  - my meals (MEAL-9) that pass the same test come first, in the same order among themselves.
- **SUG-4** Under the top 5, **Show all** lists every meal of that type that passes the filters, by protein per 100 kcal, each tagged "Fits" when its kcal is at most what is left, or "+N kcal over" (MEAL-02c, as in the mock-up).
- **SUG-5** Low carb (MEAL-14, new): given a low-carb user, a meal whose carbs are more than the carbs left that day is listed after the ones that fit, and its tag also says "+N g carbs". This is how "one carb meal on rest days" works without a special rule: once the carb meal is in the day, carb-heavy meals drop down. **\[ASSUMPTION\]**
- **SUG-6** No match (MEAL-13): when filters leave nothing for the top 5, the list says so with `NO_MATCH`, offers the up to 3 meals closest in kcal to the budget that pass the filters (MEAL-m), and adds "Too strict? Check your disliked foods in Profile" when dislikes removed any meal of that type.
- **SUG-7** Suggestions are worked out when asked and not stored, like the gym plan. The same day, answers and catalogue always give the same list.

## Day builder and food log (MEAL-02, MEAL-03, DAY)

- **DAY-1** Each day has entries. An entry is a recipe, one of my meals, or a single catalogue food, in one meal type, either **planned** or **eaten**. Recipes and my meals have a portion of 0.5 to 2.0 servings in steps of 0.25 (MEAL-4); single foods have grams from 1 to 2,000 (or household units, which are turned into grams).
- **MEAL-02a** Given my food preferences, when I open Meals, then I see a tab per meal type (my slots, SUG-1) with suggestions showing kcal, protein, fat and carbs per serving, and the day's entries for that meal type.
- **MEAL-02b** Given I add a suggestion, then it is planned for that meal type, and the day's totals and what is left of kcal, protein, fat and carbs update at once.
- **MEAL-02c** Given I remove an entry, change its portion or move it to another meal type, then the totals recalculate.
- **MEAL-03a** Given a planned entry, when I tap **Eaten**, then it counts as eaten. I can undo that.
- **MEAL-03b** Given I ate something else, when I search the food list and enter grams (or units), then it is logged as eaten, scaled to the amount. I can also add any recipe or my meal straight as eaten.
- **MEAL-03c** The day shows planned + eaten against the target for kcal, protein, fat and carbs, with what is eaten shown apart, so "1,240 kcal left" counts everything in the day and "Eaten 980" shows what is done.
- **DAY-2** Day status follows MEAL-5 on all entries of the day (planned and eaten): `IN_WINDOW`, `ROOM_LEFT` with kcal left, `OVER_TARGET` with kcal over, `UNDER_FLOOR`, plus `LOW_PROTEIN` with grams missing (examples MEAL-a to MEAL-d pass). An empty day shows no status. `UNDER_FLOOR` shows only once every meal slot has an entry or the day has passed; before that the day shows `ROOM_LEFT` (POL-1, milestone 7).
- **DAY-3** Dates: I can plan from today up to 7 days ahead and plan or log from today back to 7 days before today, the same window as workouts. Marking an entry eaten on a future date is refused with `DATE_IN_FUTURE`; dates outside the window give `DATE_OUT_OF_RANGE`. "Today" is the date in Europe/Belgrade. **\[ASSUMPTION\]**
- **DAY-4** An entry keeps the kcal and macros it had when it was added (scaled by portion). Later changes to the catalogue or to my meal do not change past days. Changing the portion scales the kept values. **\[ASSUMPTION\]**
- **DAY-5** Dislikes only filter suggestions: a disliked food can be logged normally. Logging a recipe, my meal or food with one of my allergens saves it with `ALLERGEN_WARNING`, shown on the entry (MEAL-q, PRF-04).
- **DAY-6** Entries belong to the user, and deleting the account deletes them (NFR-04).

## My meals and day templates (MEAL-9, MEAL-10)

- **MEAL-09a** I can save my own meal: a name, one or more meal types, and ingredients as catalogue foods with grams for one serving. kcal and macros are computed from the catalogue (MEAL-l). I can edit or delete it later; a deleted meal stays in past days (DAY-4).
- **MEAL-09b** My meals carry the tag `mine`, come first in suggestions when they fit (SUG-3), and are filtered by allergies and diet type like recipes but not by dislikes, since I made them. **\[ASSUMPTION\]** Example: Petar's high-protein tortilla breakfast (tortilla, eggs, turkey ham, mladi sir) as a breakfast.
- **MEAL-09c** I can start a my meal from a recipe ("Save as my meal") and change the grams.
- **MEAL-10a** I can save the current day's planned and eaten entries, without the dates, as my **training day** or **rest day** template. Saving again replaces it. I can delete a template.
- **MEAL-10b** Given a template for that kind of day (from the gym plan, SUG-2), when I open a day from today onward that has never had entries, then the template's entries are added as planned. This happens once per day: if I remove them, they do not come back. Past days are never filled. **\[ASSUMPTION\]**
- **MEAL-10c** After the template fills the day, suggestions for the open meal types follow MEAL-6 (example MEAL-k).

## Food logging in progress (ADJ-9, PROG-03e)

- **DAY-7** A day counts as **food logged** when its eaten entries add up to at least half of that day's calorie target. A day with only a coffee logged does not count. **\[ASSUMPTION\]**
- **DAY-8** The milestone 5 check-in now uses DAY-7: a slow week with food logged on at least 5 of its 7 days gives `TOO_SLOW` (−100 kcal) or `FLOOR_REACHED` as in CHK-3, and `LOG_FOOD_FIRST` only when fewer than 5 days were logged. The stub that returned 0 logged days is removed.
- **PROG-03e** The weekly summary shows "Calories on target: N of 7 days": days whose eaten kcal is within 10% of that day's target, either way (product spec PROG-03), and how many days were food logged (DAY-7). A week with no food logged shows "No food logged this week".

## API and data

- **API-2** New endpoints, written into `contract/openapi.yaml` before the controllers: food search, one food, one recipe, the day (targets, entries, totals, status, filled-from-template), suggestions for a day and meal type (top, all, no-match), add, change and delete entries, my meals (list, add, change, delete), templates (save from a day, read, delete), and the extended food preferences. Exact paths are set in the contract after this spec is approved.
- **DAT-9** Flyway migration V5 adds `food_entry` (user, date, meal type, kind, catalogue or my-meal id, name, portion or grams, kcal, protein, fat, carbs, eaten, allergen warning), `my_meal` (user, names, meal types, ingredients as JSONB), `meal_template` (user, training or rest, entries as JSONB), `food_day` (user, date, template applied), and disliked food ids and exception ids on `profile`. Deleting a user deletes all of these. **\[ASSUMPTION: ingredient and template lists as JSONB, like workout exercises in DAT-5\]**
- **DAT-10** Suggestions, recipe nutrition and day totals are not stored; only entries (with their kept values, DAY-4), my meals, templates and answers are.

## Screens

The screens follow the approved [meals mock-up](https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F) at 390 px, in light and dark, in both languages.

- **UI-5** A new **Meals** tab between Plan and Progress, so the tabs are Today, Plan, Meals, Progress, Profile (the mock-up order, with Plan for Train). *(Replaced on 23 Dec 2026 by ORG-7a, the tabs are Today, Training, Food and Progress: [redesign.md](redesign.md).)*
- **UI-6** Meals screen, top to bottom as in the mock-up: the day (Today by default, with previous and next day buttons inside the DAY-3 window), the template button ("Training day template" or "Rest day template"), the dark card with kcal left, the planned/eaten bar and protein, fat and carbs left, the meal type tabs, the filter line (PRF-04j), the entries of that meal type with Eaten, portion and remove, then the suggestion cards with the Fits or over tag and the add button, and Show all. *(Replaced on 23 Dec 2026 by ORG-10b, for the template button, which is on the Saved page: [redesign.md](redesign.md).)*
- **UI-7** Tapping a suggestion opens the recipe sheet (MEAL-04a) with a portion stepper, **Add**, **Add as eaten** and **Save as my meal**. **Log other food** opens a search sheet (FOOD-6) with grams or units. *(Replaced on 23 Dec 2026 by ORG-3, for the Log other food button: [redesign.md](redesign.md).)*
- **UI-8** My meals and templates are managed from the Meals screen's menu: a list of my meals with an editor (search foods, grams, live totals), and the two templates with Delete. *(Replaced on 23 Dec 2026 by ORG-10a, my meals and templates are on the Saved page: [redesign.md](redesign.md).)*
- **UI-9** Today gets a small meals card: eaten and planned kcal against the target, protein eaten, and **Open meals**. The full Today screen is milestone 7.
- **UI-10** Profile's food section and onboarding's food step get the disliked foods search and the exceptions per disliked group (PRF-04e, PRF-04f).

## End-to-end check

- **E2E-9** Playwright signs up a user who dislikes fish with canned tuna as an exception, opens Meals, and sees the tuna salad and not hake with chard in lunch suggestions (Show all). Runs at 390 px and 1280 px in the CI journey job.
- **E2E-10** A user adds two suggestions to today, sees the kcal left change, marks one eaten, logs 150 g of a searched food as eaten, saves the day as the training-day template, and finds it filled on the next training day.
- **E2E-11** A user whose weight falls about 0.1% a week for 3 weeks and who logged food on 5 days of the last week sees the `TOO_SLOW` check-in with −100 kcal, not `LOG_FOOD_FIRST`. **\[ASSUMPTION: done as an API test if it is too slow as a browser test\]**

## Decisions for Petar

Petar approved all seven on 30 Nov 2026.

1. The rules spec wins over the product spec in the three places at the top (deficit window of 300 kcal, low-carb macros, suggestion lists).
2. Suggestions use MEAL-2 (an even share of the day) only while the day is empty; once anything is in the day, and always for snacks, they use "what fits in what is left" (MEAL-6). With low carb, meals over the carbs left drop down the list (SUG-5), which gives you one carb meal on rest days without a special rule.
3. A day counts as food logged when what you marked eaten adds up to at least half of that day's target (DAY-7). The other way is any eaten entry at all, which is easy to game by accident.
4. Food data: the cloud sandbox cannot reach USDA FoodData Central right now. Recommended: allow the host `api.nal.usda.gov` for the sandbox (one approval card), so the ~120 raw foods get exact USDA values and ids. Local packaged foods (mladi sir, kajmak, ajvar, pavlaka, ćureća šunka, protein tortilla and about 25 more) start with typical Serbian label values marked `label:typical`; if you send photos of the labels you actually buy (your protein tortilla first), those rows get your exact numbers.
5. A logged entry keeps its kcal and macros from the day it was logged, so later fixes to the catalogue or your own meals don't rewrite past days (DAY-4).
6. Templates fill a day once, the first time you open it from today onward, and never fill past days (MEAL-10b). Plans can go 7 days ahead; eating can be logged 7 days back.
7. My meals are filtered by allergies and diet type but not by your dislikes, because you made them (MEAL-09b).

## Proposed recipe list (RCP-1)

Names in Serbian with English. Fish dishes are there for users who eat fish; with fish disliked and canned tuna allowed, only the tuna dishes show. **\[ASSUMPTION: Petar can swap any of these\]**

**Breakfast (10):** Ovsena kaša sa kiselim mlekom i šljivama (oats, yogurt, plums) · Omlet sa mladim sirom i paprikom (omelette, fresh cheese, peppers) · Proteinska tortilja sa jajima i ćurećom šunkom (protein tortilla, eggs, turkey ham) · Posni sir sa jabukom i medom (low-fat cottage cheese, apple, honey) · Grčki jogurt sa ovsenim pahuljicama i bobicama (Greek yogurt, oats, berries) · Kajgana sa šunkom i integralnim hlebom (scrambled eggs, ham, wholegrain bread) · Integralni hleb sa mladim sirom i paradajzom (wholegrain bread, fresh cheese, tomato) · Palačinke od ovsenih pahuljica i posnog sira (oat and cottage cheese pancakes) · Jaja na oko sa spanaćem (fried eggs with spinach) · Proja sa sirom i kiselim mlekom, lakša (light cornbread with cheese, yogurt)

**Lunch and dinner (29):** Pileći file sa pirinčem i povrćem (chicken breast, rice, vegetables) · Ćuretina sa povrćem sa roštilja (grilled turkey, zucchini, peppers) · Punjene paprike sa junetinom (peppers stuffed with lean beef and rice) · Pileći ražnjići sa šopskom salatom (chicken skewers, Shopska salad) · Ćevapi sa lukom i salatom (ćevapi with onion and salad) · Pljeskavica sa kupusom, bez lepinje (burger patty with cabbage salad, no bun) · Junetina u gulašu sa pireom (beef goulash, mashed potato) · Đuveč sa piletinom (chicken and vegetable rice bake) · Boranija sa junetinom (green bean and beef stew) · Grašak sa piletinom (pea and chicken stew) · Prebranac sa kobasicom, lakši (light baked beans with sausage) · Posni pasulj (bean stew, vegetarian) · Čorba od sočiva (lentil soup) · Musaka od krompira sa junetinom (potato and beef moussaka) · Svinjski file sa povrćem (pork tenderloin with vegetables) · Pečena piletina sa krompirom (roast chicken and potatoes) · Pileća supa sa rezancima (chicken noodle soup) · Testenina sa ćuretinom u paradajz sosu (pasta, turkey, tomato sauce) · Tortilja sa piletinom i povrćem (chicken wrap) · Rižoto sa piletinom i pečurkama (chicken and mushroom risotto) · Pileća džigerica sa lukom (chicken liver with onion) · Ćufte u paradajz sosu (meatballs in tomato sauce) · Pohovana piletina iz rerne (oven-crumbed chicken) · Zapečeni karfiol sa sirom i jajima (cauliflower bake with cheese and eggs) · Salata od leblebija sa feta sirom (chickpea salad with feta) · Salata sa tunjevinom i pasuljem (canned tuna, white beans, onion) · Salata od tunjevine sa krompirom i jajetom (canned tuna, potatoes, egg) · Oslić sa blitvom i krompirom (hake, Swiss chard, potatoes) · Pastrmka sa krompirom (trout with potatoes)

**Snacks (8):** Posni sir sa voćem (cottage cheese with fruit) · Grčki jogurt sa orasima (Greek yogurt, walnuts) · Kuvana jaja sa paradajzom (boiled eggs, tomato) · Proteinski šejk sa mlekom i bananom (protein shake, milk, banana) · Pirinčani krekeri sa ćurećom šunkom (rice cakes, turkey ham) · Kefir i bademi (kefir, almonds) · Šargarepa i humus (carrots, hummus) · Jabuka i kikiriki puter (apple, peanut butter)
