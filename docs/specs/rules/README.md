# PFT App: Weight-loss plan rules spec

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

One file per rule group. Rule IDs match test names.

- [VAL: Inputs and validation](val.md)
- [CAL: Calorie target](cal.md)
- [MAC: Macros](mac.md)
- [MEAL: Meal suggestions](meal.md)
- [SPL: Weekly gym split](spl.md)
- [EXP: Exercise prescription](exp.md)
- [PRG: Progression and deload](prg.md)
- [ADJ: Weekly check-in and plateaus](adj.md)

## Scope and conventions

The app turns a user profile into three outputs: a daily calorie and macro target, a weekly gym plan, and weekly adjustments based on check-ins. Every rule below has an ID and example cases with exact expected outputs, so each case can become one failing test first.

- **Rule IDs:** `CAL-n` calories, `MAC-n` macros, `SPL-n` gym split, `EXP-n` exercise prescription, `PRG-n` progression, `ADJ-n` weekly adjustment, `VAL-n` input validation.
- **Units:** internally metric (kg, cm, kcal, grams). Imperial is converted at the UI edge only.
- **Rounding:** compute with full precision, round only the final output. Calories round to the nearest 10 kcal, grams of macros to the nearest whole gram, weights on the bar to the nearest 2.5 kg.
- **Purity:** every rule is a pure function of its inputs (no clock, no randomness), so tests need no mocks.
- **Not medical advice:** the app shows a disclaimer and refuses to generate a deficit plan for the excluded groups in VAL rules.

## Assumptions and open questions

Every number above is a common evidence-based default, picked so the spec is testable now. Each one below is easy to change before tests are written.

**Assumptions made**

- Mifflin-St Jeor for BMR, with the standard 5 activity multipliers.
- Deficit from the chosen pace (0.5, 0.75 or 1.0% of body weight a week, default 0.5), capped at 25% of TDEE, floors of 1,200 kcal (female) and 1,500 kcal (male).
- Protein 2.0 g per kg of reference weight; fat 25% with a 0.6 g/kg minimum.
- Full commercial gym equipment is available.
- The user logs weight, sets, reps and RIR by hand; no wearable data yet.
- Metric units internally; imperial only as a display option.

**Questions for Petar**

- [x] Answered: the user picks 0.5, 0.75 or 1.0% of body weight a week (CAL-3).
- [x] Are the 1,200 / 1,500 kcal floors and 2.0 g/kg protein acceptable, or do you want different values? Answered: yes, and checked. The floors are the bottom of the calorie ranges in the 2013 AHA/ACC/TOS obesity guideline (1,200 to 1,500 kcal for women, 1,500 to 1,800 kcal for men). 2.0 g/kg is the top of the ISSN 1.4 to 2.0 g/kg range for people who exercise, and up to 2.3 to 3.1 g/kg is suggested when dieting (see Sources).
- [x] Do we need home or dumbbell-only plans in v1, or gym only? Answered: gym only in v1; home kettlebell plans in v1.1 or v1.2.
- [x] Answered: meal suggestions with calories and nutrients that the user combines freely (see MEAL rules). Diet types: yes, vegetarian and allergies (MEAL-11 to MEAL-13); local foods per MEAL-7.
- [x] Is asking for RIR after each set acceptable, or should progression use reps only to keep logging simple? Answered: RIR for the last set only, optional, and the whole session can be logged after training (PRG-7).
- [x] Sex is used only for the BMR constant and floors. Is male/female enough for v1? Answered: yes.
- [x] Should the gym and meal rules live in a repo as Markdown spec files next to the tests once the repo exists? Answered: yes. One Markdown file per rule group (calories, macros, meals, split, prescription, progression, adjustment) in a specs folder, with rule IDs matching test names.

## Sources

- [Helms, Aragon, Fitschen 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/): 0.5 to 1% body weight loss per week to keep muscle.
- [Antonio et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7353221/): high protein and body composition in people who train.
- [Jensen et al. 2013, AHA/ACC/TOS obesity guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889): 1,200 to 1,500 kcal/day for women and 1,500 to 1,800 for men; diets under 800 kcal only with medical supervision.
- [Jäger et al. 2017, ISSN protein position stand](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/): 1.4 to 2.0 g/kg/day for exercising people; 2.3 to 3.1 g/kg/day may help keep lean mass in a deficit.
