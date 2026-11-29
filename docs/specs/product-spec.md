# PFT App: Product Specification v1.0

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/2yD4JeBLbN3vzn2e3EGn5J

Nov 28, 2026 · @Petar Relic

## Status and how to read this

This is v1.0 of the spec, accepted by Petar on 28 November 2026, for PFT App, a personal fitness trainer web app for losing weight. It is the source of truth for Specification Driven Development: no code is written for a feature until its stories and acceptance criteria here are agreed.

- **\[ASSUMPTION\]** marks a guess Claude made. Confirm or correct it.
- **\[OPEN\]** marks a question that blocks or shapes the design. Answers go in the last section.
- Story IDs (for example `PRF-01`) are stable. Tests should reference them, so each acceptance criterion maps to at least one automated test.
- Acceptance criteria use Given / When / Then so they can be turned directly into failing tests first (TDD).

## Vision and goals

PFT App acts as a pocket personal trainer: it turns a user's body data and goal weight into a daily calorie target, a weekly gym plan and a meal plan, then adjusts them from logged progress.

**Goals for v1**

1. A user can go from sign-up to a personalised gym plan and meal plan in under 10 minutes.
2. A user can log weight, workouts and meals in under 1 minute per entry.
3. A user can see whether they are on track toward their goal weight at any time.
4. The plans stay within safe limits (see Domain rules).

**Non-goals for v1**

- Native Android or iOS apps (planned later; the architecture must allow them).
- Social features, coaches, chat or community.
- Wearable or smart-scale integrations.
- Medical advice. The app shows a disclaimer and does not treat conditions.
- Payments and subscriptions. **\[ASSUMPTION\]** v1 is free and personal.

**Success metrics** **\[ASSUMPTION\]**

| Metric | Target |
| --- | --- |
| Weekly logging rate | Weight logged at least 3 of 7 days |
| Workout adherence | 75% or more of planned sessions marked done |
| Weight trend | Average loss of 0.5 to 1.0% of body weight per week |

## Users

v1 serves Petar plus a few friends who get the link, so the primary persona is built around Petar and the second covers friends who have trained before. **\[ASSUMPTION\]** on all details below until confirmed.

| Persona | Who | Needs | Constraints |
| --- | --- | --- | --- |
| P1 Gym beginner who wants to lose weight (primary) | Adult with 10 to 25 kg to lose, has gym access, little training knowledge | A clear plan for each gym day; simple meals that hit a calorie target; proof of progress | 3 to 4 gym sessions a week of about 60 minutes; cooks at home most days |
| P2 Returning lifter | Trained before, regained weight | Progressive overload tracking; higher protein targets | Wants control over exercise choice |

The only role in v1 is **User**. There is no admin UI; exercise and food catalogues are seeded from data files. Sign-up is open to anyone who has the link; invite codes are not in v1 \[ASSUMPTION\].

## Scope: v1 (MVP) and later

v1 ships the four core features below as a responsive web app (works on a phone browser). Everything else waits.

| Area | v1 (MVP) | Later |
| --- | --- | --- |
| Account | Email and password sign-up, log in, log out, delete account | Google / Apple sign-in |
| Profile and goals | Body data, activity level, goal weight, calorie target | Body fat %, measurements |
| Gym plan | Generated weekly plan from templates, workout logging, progressive overload hint | Video demos, custom exercise builder, home workouts |
| Meal plan | Daily calorie and macro targets, Meal suggestions with calories and macros, user combines their own day, meal logging | Barcode scanner, shopping list, external food database |
| Progress | Weight log, trend chart, weekly summary, plan adjustment prompt | Photos, more body measurements, reminders and push notifications |
| Platforms | Web (desktop and mobile browser) | Android, then maybe iOS |
| Units | Metric (kg, cm) **\[ASSUMPTION\]** | Imperial toggle |

## Features, user stories and acceptance criteria

Each story has an ID, a priority (Must / Should for v1) and Given / When / Then criteria. Each criterion becomes at least one test before the code is written.

### F1 Account (ACC)

**ACC-01 Sign up (Must).** As a new user, I want to create an account with email and password so that my data is private to me.

- Given no account exists for an email, when I submit a valid email and a password of 10 or more characters, then an account is created and I am logged in.
- Given an account exists for that email, when I sign up again, then I see "An account with this email already exists" and no second account is created.
- Given a password shorter than 10 characters, when I submit, then I see a validation error and no account is created.

**ACC-02 Log in and out (Must).** As a user, I want to log in and out so that I can use the app on several devices.

- Given valid credentials, when I log in, then I land on the Today screen.
- Given wrong credentials, when I log in, then I see "Email or password is incorrect" without saying which one.
- Given 5 failed attempts in 15 minutes, when I try again, then login is blocked for 15 minutes.

**ACC-03 Delete account (Must).** As a user, I want to delete my account so that my health data is removed.

- Given I confirm deletion by typing my email, when I submit, then all my data is deleted and I am logged out.

### F2 Profile and goals (PRF)

**PRF-00 Onboarding questionnaire (Must).** As a new user, I want a short step-by-step questionnaire right after sign-up so that my plans are personalised before I start.

- Given I have just created an account, when I log in for the first time, then I see the questionnaire, and I cannot open Today or the plans until it is complete.
- Given the questionnaire, then it has these steps in order: 1 body data (PRF-01), 2 goal and pace (PRF-02), 3 training: days per week, session length, experience and an equipment checklist (PRF-03), 4 food preferences (PRF-04), 5 health disclaimer, 6 summary.
- Given the equipment step, then I can tick barbell, dumbbells, bench, cable machine, weight machines and pull-up bar, with all ticked by default. **\[ASSUMPTION\]**
- Given I leave in the middle, when I log in again, then I return to the first unfinished step with earlier answers kept.
- Given I am on any step after the first, when I tap Back, then I see my earlier answers and can change them.
- Given the summary step, then I see my calorie target, macros, estimated goal date and training week, and when I tap Create my plan, the gym plan and meal plan are generated and I land on Today.
- Given onboarding is complete, then every answer can be changed later in Profile (PRF-05).

**PRF-01 Onboarding profile (Must).** As a new user, I want to enter my body data so that the app can personalise my plans.

- Given I am on onboarding, when I enter sex, birth date, height (100 to 250 cm), current weight (30 to 300 kg) and activity level, then the profile is saved.
- Given a value outside its range, when I submit, then the field shows its allowed range and nothing is saved.
- Given I am under 18, when I submit, then I see that the app is for adults only and onboarding stops. **\[ASSUMPTION\]**

**PRF-02 Set a goal (Must).** As a user, I want to set a goal weight and a pace so that I know when I can reach it.

- Given my profile, when I set a goal weight lower than my current weight and choose a pace of 0.5%, 0.75% or 1.0% of body weight per week (Helms et al. 2014), then the app shows my daily calorie target and an estimated goal date.
- Given a goal weight that gives a BMI under 18.5, when I submit, then I see a warning and must pick a higher goal.
- Given a pace whose calorie target falls below the safety floor, when I submit, then the target is raised to the floor and the estimated date is recalculated.

**PRF-03 Training preferences (Must).** As a user, I want to set my gym days and experience so that the plan fits my week.

- Given onboarding, when I choose 2 to 6 training days per week, a session length (30 to 120 min, Petar 29 Nov 2026) and experience (beginner, intermediate), then these are saved and used by the gym plan.
- Given I mark equipment as unavailable, when a plan is generated, then no exercise needs that equipment.

**PRF-04 Food preferences (Must).** As a user, I want to set my diet type, allergies and foods I dislike so that suggested meals suit me.

- Given I choose a diet type (omnivore or vegetarian) and allergies (lactose, gluten, eggs, nuts, fish, shellfish, soy, sesame), when meal suggestions are shown, then no recipe breaks them (rules spec MEAL-11, MEAL-12). Given no recipe fits my filters for a meal type, then I see a clear "no match" message with a hint to relax a dislike (MEAL-13).
- Given the questionnaire food step, then I can mark disliked foods either as a whole group (for example fish, mushrooms, offal) or as single foods.
- Given I dislike a group, then I can add exceptions inside it (for example dislike fish, but canned tuna is fine).
- Given my dislikes and exceptions, when meal suggestions are shown, then no recipe contains a disliked food unless that food is one of my exceptions. With fish disliked and canned tuna allowed, a tuna salad is shown and grilled hake is not.
- Given allergies, then exceptions cannot override them: an allergen is never suggested.
- Given I log a food I marked as disliked, then it is logged normally; dislikes only filter suggestions. Given I hand-log a food that contains one of my allergens, then it is logged with an allergen warning.

**PRF-05 Edit profile (Must).** As a user, I want to change my data so that plans stay correct.

- Given I change weight, activity level or goal, when I save, then the calorie target is recalculated and I am asked whether to regenerate my plans.

### F3 Gym plan (GYM)

**GYM-01 Generate a weekly plan (Must).** As a user, I want a gym plan for my week so that I know what to do each session.

- Given my training days and experience, when the plan is generated, then each training day has one session from a template: full body for 2 to 3 days, upper / lower for 4 days, push / pull / legs + upper / lower for 5 days. **\[ASSUMPTION\]**
- Given a session, then it lists 4 to 7 exercises, each with sets, a rep range and rest time, and fits the chosen session length.
- Given the same inputs, when the plan is generated twice, then the result is the same (deterministic, so it can be tested).

**GYM-02 See today's workout (Must).** As a user, I want to open today's session so that I can follow it in the gym on my phone.

- Given today is a training day, when I open Today, then I see the session's exercises in order.
- Given today is a rest day, when I open Today, then I see "Rest day" and the next session's day.

**GYM-03 Log a workout (Must).** As a user, I want to log the weight and reps I did so that progress is tracked.

- Given a session is open, when I enter weight (kg) and reps per set and tap Finish, then the workout is saved with today's date.
- Given I skip an exercise, when I finish, then it is saved as skipped, not as zero.
- Given I lose connection mid-session, when connection returns, then entered sets are not lost. **\[ASSUMPTION\]** needs offline storage.

**GYM-04 Progressive overload hint (Should).** As a user, I want the app to tell me when to add weight so that I keep getting stronger.

- Given I hit the top of the rep range on all sets of an exercise in 2 sessions in a row, when that exercise comes up next, then the suggested weight is raised by 2.5 kg (upper body) or 5 kg (lower body).
- Given I miss the bottom of the rep range in 2 sessions in a row, then the suggested weight is lowered by 10%.

**GYM-05 Swap an exercise (Should).** As a user, I want to swap an exercise so that I can work around busy equipment.

- Given an exercise in a session, when I tap Swap, then I see alternatives for the same muscle group with my available equipment, and my choice replaces it for that session only.

### F4 Meal plan (MEAL)

**MEAL-01 Daily targets (Must).** As a user, I want to see my daily calories and macros so that I know what to eat.

- Given my calorie target, then protein is 2.0 g per kg of reference weight, where reference weight = the lower of current weight and the weight at BMI 25 for my height (180 cm and 95 kg give 81 kg and 162 g), matching the rules spec (the ISSN advises 1.4 to 2.0 g/kg a day for exercising people, and more in a calorie deficit), fat is 25% of calories and carbs fill the rest. **\[ASSUMPTION\]**
- Given the targets, then they are shown in grams and as a percentage.

**MEAL-02 Meal suggestions and day builder (Must).** As a user, I want meal suggestions with calories and macros for each, so that I can combine what I feel like eating and still stay in my deficit. The app does not impose a fixed daily menu.

- Given my food preferences, when I open Meals, then I see suggestions grouped by meal type (breakfast, lunch, dinner, snack), each showing calories, protein, fat and carbs per serving.
- Given I add a suggestion to today, then today's planned totals and the remaining calories and macros update at once.
- Given my remaining calories, then suggestions that fit what is left are marked "Fits", and ones that would take me over the target are marked with how many kcal over.
- Given I have planned meals for today, then I see planned versus target for calories, protein, fat and carbs, with a clear sign when I am inside the deficit window (target minus 10% up to target). **\[ASSUMPTION\]** window width.
- Given I remove or swap a meal, then the totals recalculate.
- Given I change the portion (0.5 to 2 servings), then calories and macros scale with it.

**MEAL-03 Log food (Must).** As a user, I want to log what I actually ate so that I can see my real intake.

- Given a meal I added to today, when I tap Eaten, then its calories and macros are added to today's totals.
- Given I ate something else, when I search the food list and enter grams, then it is logged with calories and macros scaled to the amount.
- Given today's log, then I see eaten versus target for calories, protein, fat and carbs.

**MEAL-04 Recipe details (Should).** As a user, I want to see ingredients and steps so that I can cook the meal.

- Given a recipe, when I open it, then I see ingredients with grams, steps, prep time and nutrition per serving.

### F5 Progress tracking (PROG)

**PROG-01 Log weight (Must).** As a user, I want to log my weight so that I can see if the plan works.

- Given today, when I enter a weight between 30 and 300 kg, then it is saved for today; a second entry on the same day replaces the first.
- Given I forgot a day, when I pick a past date up to 30 days back, then I can log for that date.

**PROG-02 Weight trend (Must).** As a user, I want to see my weight trend so that daily ups and downs do not discourage me.

- Given at least 2 weight entries, when I open Progress, then I see a chart of daily weights and a 7-day moving average, with the goal weight as a line.
- Given the trend, then I see total change since start and the current average rate in kg per week.

**PROG-03 Weekly summary (Should).** As a user, I want a weekly summary so that I can review my week.

- Given a completed week **(Monday to Sunday)**, then the summary shows weight change, sessions done versus planned, and days within 10% of the calorie target.

**PROG-04 Plan adjustment prompt (Should).** As a user, I want the app to suggest changes when I stall so that I keep losing weight.

- Given 14 or more days of weight data and an average loss under 0.25% of body weight a week over the last 2 weeks, with food logged on at least 5 of 7 days in each week, then the app suggests lowering the target by 100 kcal, never below the safety floor, unless the waist shrank by 1.0 cm or more in the same 2 weeks (see PROG-05).
- Given the average rate is faster than 1.0% of body weight a week for 2 weeks, then the app suggests raising the target by 100 kcal. Given a rate between 0.25% and 0.5% a week, then the app shows "Slow but on track" and changes nothing.
- Given a suggestion, when I accept or dismiss it, then my choice is saved and the same suggestion is not shown again for 7 days.

**PROG-05 Waist measurement and recomposition (Should).** As a user who lifts weights, I want to track my waist as well as my weight so that I can see fat loss even when muscle gain keeps the scale still.

- Given Progress, when I enter a waist measurement in cm (measured at the navel), then it is saved for that date; the app reminds me once a week.
- Given 2 weeks in which my average loss was under 0.25% of body weight a week and my waist shrank by 1.0 cm or more, then the app shows "You are likely losing fat and gaining muscle" and does not suggest lowering calories.
- Given 14 days with flat weight, flat waist and food logged on fewer than 5 of 7 days in either week, then the app asks me to log food for a week before it suggests any change, because the real intake is unknown.

### F6 Today screen (HOME)

**HOME-01 Today overview (Must).** As a user, I want one screen for today so that I know what to do now.

- Given I am logged in, when I open the app, then I see today's workout (or rest day), today's meals with eaten versus target, and a quick weight entry.

## Domain rules and formulas

The calorie target comes from the Mifflin-St Jeor BMR, an activity multiplier and a deficit set by the chosen pace, capped by safety limits. These are pure functions in the domain core and the first things to build with TDD. Figures are standard values from memory, not looked up for this draft; treat them as approximate until reviewed.

**1. Basal metabolic rate (BMR, kcal per day)**, with weight w in kg, height h in cm, age a in years, and s = +5 for male, −161 for female:

```latex
BMR = 10w + 6.25h - 5a + s
```

**2. Total daily energy expenditure (TDEE)** = BMR × activity factor.

| Activity level | Description | Factor |
| --- | --- | --- |
| Sedentary | Desk job, little walking | 1.2 |
| Light | Training 1 to 3 days a week | 1.375 |
| Moderate | Training 3 to 5 days a week | 1.55 |
| Very active | Training 6 to 7 days or physical job | 1.725 |

**3. Daily deficit from pace** p in kg per week (p = chosen pace % × current weight, so 0.5% of 100 kg = 0.5 kg), using about 7,700 kcal per kg of body fat:

```latex
deficit = \frac{p \times 7700}{7}
```

**4. Calorie target** = TDEE − deficit, then apply the safety rules, in this order:

1. The deficit is never more than 25% of TDEE. **\[ASSUMPTION\]**
2. The target is never below the floor: 1,500 kcal for male, 1,200 kcal for female. **\[ASSUMPTION\]**
3. The target is rounded to the nearest 10 kcal.

**5. Estimated goal date** = today + (current weight − goal weight) ÷ effective pace, where effective pace = (TDEE − final target) × 7 ÷ 7700.

**6. BMI** = weight ÷ (height in m)². A goal weight with BMI under 18.5 is rejected (PRF-02).

**7. Age** is computed from birth date on the day of each calculation, so targets update on birthdays.

**Worked example for tests** **\[ASSUMPTION\]** (male, 35 years, 180 cm, 100 kg, moderate, 0.5 kg per week): BMR = 1,000 + 1,125 − 175 + 5 = 1,955; TDEE = 1,955 × 1.55 = 3,030.25; deficit = 550; target = 2,480 kcal.

**Evidence for the safety limits.** The limits stay as set above; protein is raised to 2.0 g/kg and waist tracking is added (PROG-05).

| Rule | Value in the app | What the sources say |
| --- | --- | --- |
| Pace | Target 0.5 to 1.0% of body weight a week (Helms et al. 2014, matching the rules spec) | Slower loss preserves lean mass better in leaner people; a bigger deficit is tolerable at higher body fat ([ISSN, diets and body composition](https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/)) |
| Deficit | From pace, capped at 25% of TDEE | About 500 kcal a day gives about 0.45 kg (1 lb) a week ([Cleveland Clinic](https://health.clevelandclinic.org/how-many-calories-a-day-should-i-eat/)) |
| Calorie floor | 1,200 kcal (female), 1,500 kcal (male) | Below 1,200 kcal it is hard to get all nutrients, and eating too little can stall loss ([Cleveland Clinic](https://health.clevelandclinic.org/how-many-calories-a-day-should-i-eat/)); the 1,500 kcal male floor is a common rule of thumb, not from these sources |
| Protein | 2.0 g per kg of reference weight (lower of current weight and BMI-25 weight) | 1.4 to 2.0 g/kg a day suits most exercising people; 2.3 to 3.1 g/kg of fat-free mass may be needed to keep muscle in a deficit ([ISSN, protein and exercise](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153)) |
| Recomposition | Flat scale + waist down 1.0 cm or more in 2 weeks = no calorie cut (PROG-05); strength trend shown as a supporting signal | Resistance-trained people gained lean mass while losing fat in several studies ([ISSN, diets and body composition](https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/)) |

The app gives general guidance, not medical advice; the onboarding disclaimer (NFR-07) says so.

## Data model

Thirteen entities cover v1; each belongs to one user except the seeded catalogues (Exercise, Food, Recipe), which are shared and read-only.

| Entity | Key fields | Relations |
| --- | --- | --- |
| User | id, email, passwordHash, createdAt | has one Profile, one Goal |
| Profile | sex, birthDate, heightCm, activityLevel, trainingDays, sessionMinutes, experience, unavailableEquipment\[\], dietType, allergies\[\], dislikedGroups\[\], dislikedFoodIds\[\], exceptionFoodIds\[\] | belongs to User |
| Goal | startWeightKg, goalWeightKg, paceKgPerWeek, calorieTarget, proteinG, fatG, carbsG, startDate, estimatedDate | belongs to User |
| Exercise | id, name, muscleGroup, equipment, bodyRegion (upper / lower), defaultRepRange | catalogue |
| WorkoutPlan | id, weekStart, templateName | belongs to User; has many PlannedSession |
| PlannedSession | dayOfWeek, order, items\[ exerciseId, sets, repMin, repMax, restSec, suggestedKg \] | belongs to WorkoutPlan |
| WorkoutLog | date, plannedSessionId, sets\[ exerciseId, setNo, kg, reps, skipped \] | belongs to User |
| Food | id, name, kcalPer100g, proteinPer100g, fatPer100g, carbsPer100g, group (fish, meat, dairy, ...), tags (vegan, nuts, ...) | catalogue |
| Recipe | id, name, mealType, servings, ingredients\[ foodId, grams \], steps\[\], prepMin | catalogue; nutrition derived from Food |
| MealPlanDay | date, meals\[ mealType, recipeId \] | belongs to User |
| FoodLogEntry | date, mealType, recipeId or foodId, grams, kcal, proteinG, fatG, carbsG | belongs to User |
| WeightEntry | date (unique per user), weightKg | belongs to User |
| Suggestion | type, createdAt, status (shown, accepted, dismissed), deltaKcal | belongs to User |

Nutrition on FoodLogEntry is copied at log time, so later changes to a recipe never rewrite history.

PROG-05 adds a **WaistEntry** (date, waistCm; unique per user and date), owned by User like WeightEntry.

**Catalogue content for v1.** The seeded catalogue holds about 150 foods and 40 to 50 recipes, all built from ingredients that are easy to buy in Serbia (for example from local supermarkets and green markets) and from dishes common in Serbian home cooking. No exotic or imported-only ingredients. Each food carries nutrition per 100 g taken from a named food composition source, recorded in a `source` field. **\[OPEN\]** which source to use; Claude will check what Serbian or regional tables exist before seeding.

## Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-01 | Responsive | Every screen works from 360 px phone width to desktop. The phone is the main device (Petar): every screen is designed phone first, then scaled up to tablet and desktop, and the app can be installed to the home screen as a PWA. End-to-end tests run at phone size as well as desktop. |
| NFR-02 | Performance | Today screen loads in under 2 s on a mid-range phone over 4G; API p95 under 300 ms. |
| NFR-03 | Offline | Workout logging (GYM-03) keeps entries locally when offline and syncs when back online. |
| NFR-04 | Security | Passwords hashed with Argon2 or bcrypt; HTTPS only; every API call checks that data belongs to the caller. |
| NFR-05 | Privacy | Health data is personal data under Serbia's Law on Personal Data Protection, which follows GDPR closely **\[ASSUMPTION: meeting GDPR rules covers it\]**: export and delete on request, no third-party trackers. |
| NFR-06 | Accessibility | WCAG 2.2 AA: keyboard use, labels on all inputs, contrast 4.5:1. |
| NFR-07 | Safety | A health disclaimer is shown at onboarding and must be accepted; calorie and pace limits in Domain rules are enforced on the server, not only in the UI. |
| NFR-08 | Quality | Domain core at 90% or more line coverage; every acceptance criterion has a named test referencing its story ID. |
| NFR-09 | Portability | All business rules live in the Java domain core behind the API, with no framework imports; web and mobile clients hold no rules, so mobile apps reuse them through the API. |

**NFR-10 Languages and units.** The UI ships in Serbian and English; the user picks a language in onboarding and can change it in Profile, and the default follows the browser language. All UI text comes from translation files, never hard-coded, and a test fails if a key is missing in either language. Food and recipe names and steps are stored in both languages. Serbian uses Latin script **\[ASSUMPTION\]**. Units are metric only (kg, cm, g, kcal); dates and numbers use the chosen language's format (for example 1.234,5 in Serbian).

**NFR-11 Modern visual design.** The app must look polished and distinctive, not like a plain default template (Petar, 28 November 2026).

- A small design system comes first: brand colours, type scale, spacing, corner radius and shadows as design tokens, shared by web and the later mobile apps.
- Light and dark mode from v1.
- Data is shown visually wherever it helps: progress rings for calories and macros, a clean weight and waist trend chart, cards for meals and workouts.
- Subtle motion for feedback (a set ticked off, a meal added), respecting the system "reduce motion" setting.
- Phone-first layouts with large touch targets for use in the gym.
- Suggested tools: Tailwind CSS with an accessible component kit (for example shadcn/ui on Radix) and a chart library; final choice at implementation. **\[ASSUMPTION\]**
- Before UI code is written, Claude makes mock-ups of the key screens (onboarding, Today, workout, meals, progress) for Petar to approve; the approved designs become the visual spec for UI tests.

## Architecture and TDD strategy

The API is Java 25 and owns every business rule in a framework-free domain core; the web app (and later the mobile apps) are TypeScript clients that only display data and call the API through one generated, typed client. This follows Petar's answer to Q5.

&#91;embedded content: proposed architecture · 3 clients, shared packages, 1 API\]

Because the rules live only on the server, the web app and the future mobile apps cannot drift apart: they all get the same calorie target, plan and suggestions from the same tested Java code. The clients share one TypeScript package for the API client and the offline queue.

| Layer | Suggested choice | Why it is mobile ready |
| --- | --- | --- |
| Web UI | React + TypeScript + Vite, responsive, installable PWA | Same React skills and component patterns carry over to React Native |
| Mobile UI (later) | React Native with Expo, TypeScript | Imports the same shared API client package as the web app |
| Shared client package | TypeScript API client generated from the OpenAPI contract, plus the offline queue | One typed client for web and mobile; no business rules in it |
| API | Java 25 with Spring Boot, REST, OpenAPI contract | Any client, native or web, can use it |
| Domain core | Plain Java module: records, pure functions, no Spring or database imports | Rules are written and tested once, on the server |
| Auth | Token based (short-lived access + refresh token), Spring Security | Works for browsers and mobile apps, unlike cookie-only sessions |
| Database | PostgreSQL, schema migrations with Flyway | Relational data with clear ownership per user |
| Offline | Local queue on the client for workout logs, synced through the API | Same pattern works with mobile local storage |

**Clean Code boundaries.** The Java API follows ports and adapters (hexagonal): domain classes such as `CalorieTargetCalculator` and `WeeklyPlanGenerator` depend only on interfaces (repositories, `Clock`), and adapters for PostgreSQL, REST controllers and security sit outside. ArchUnit tests enforce that the domain module never imports Spring or JPA. Small single-purpose methods, intention-revealing names, no business logic in controllers or React components.

**TDD workflow per story**

1. Pick a story and turn each Given / When / Then into a failing test named with the story ID, for example `PRF-02: raises target to the safety floor` (JUnit 5 `@DisplayName`).
2. Write the minimum code to pass, then refactor with tests green.
3. Order of build: domain unit tests (JUnit 5 + AssertJ) first, then API integration tests (Spring Boot Test + Testcontainers with a real PostgreSQL), then UI component tests (Vitest + Testing Library), then a few end-to-end journeys (Playwright): sign up and finish the questionnaire, log a workout, log weight and see the trend.
4. The clock and random seeds are injected, so plan generation and date maths are deterministic in tests.
5. The OpenAPI contract is checked in CI, so a change to the API that breaks the generated TypeScript client fails the build.

**Suggested build order:** domain rules (Domain rules section) → profile and goals → gym plan → progress → meal plan → Today screen.

**Hosting for v1 (free).** Heroku ended its free dynos and free Postgres on 28 November 2022 ([Heroku changelog](https://devcenter.heroku.com/changelog-items/2502)), so it is not an option at no cost. The free setup below fits a few users:

| Part | Service | Free tier limits |
| --- | --- | --- |
| Java 25 API | [Render](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026) web service, deployed from a Dockerfile | Sleeps after 15 min idle, about 1 min to wake; 750 instance hours a month |
| Web app | Render static site | Static files from the React build |
| Database | [Neon](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026) PostgreSQL | 3 GiB per branch, scales to zero when idle |

Render's own free PostgreSQL is avoided because it expires 30 days after creation. The first request after idle time is slow; that is acceptable for a few friends, and a paid plan removes it later. Free tiers change often, so check limits again before deploying. Prices and limits as of the source dates (Render April 2026, Koyeb January 2026).

## Open questions for Petar

The first five shape v1 the most; answer inline or in a comment.

- [x] **\[ANSWERED\] Q1 Users:** Is v1 only for you, or should friends be able to sign up too? Answer: v1 will be deployed and shared by link with a few friends, so accounts and per-user data stay in v1.
- [x] **\[ANSWERED\] Q2 Your profile: each user answers this in the onboarding questionnaire (PRF-00), so the spec fixes no values.** How many training days a week, how long per session, and which equipment does your gym have?
- [x] **\[ANSWERED\] Q3 Food: diet type, allergies and disliked foods with exceptions are asked in the questionnaire (PRF-04). suggestions with calories and macros that you combine yourself, no strict menu (MEAL-02). Asked in onboarding: diet type or allergies?** Do you want a full generated menu each day, or only calorie and protein targets with a food log? Any diet type or allergies?
- [x] **\[ANSWERED\] Q4 Food data: a seeded list of about 150 foods and 40 to 50 recipes, local to Serbia (see Catalogue content in Data model).** Is a small seeded list of about 150 foods and 40 recipes enough for v1, or do you need a large external database (for example Open Food Facts or USDA)? Local foods matter here.
- [x] **\[ANSWERED\] Q5 Tech stack: Java 25 for the API, TypeScript for the UI (see Architecture).** Are you fine with TypeScript end to end (React web, Node API, React Native later), or do you prefer another language you know?
- [x] **\[ANSWERED\] Q6 Units and language: metric only; the app supports Serbian and English (NFR-10).** Metric only for v1? Should the app be in Serbian, English, or both?
- [x] **\[ANSWERED\] Q7 Hosting: free hosting; Heroku is no longer free, so v1 uses Render + Neon (see Hosting for v1).** Any preference or budget (free tier is assumed)?
- [x] **\[ANSWERED\] Q8 Pace limits: researched and kept, with protein raised and waist tracking added (see Evidence for the safety limits).** Are the pace options of 0.25 to 1.0 kg per week and the 1,200 / 1,500 kcal floors acceptable?
- [x] **\[ANSWERED\] Q9 Week start: Monday.** Monday or Sunday?
