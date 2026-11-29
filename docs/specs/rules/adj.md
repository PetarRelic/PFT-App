# ADJ: Weekly check-in and plateaus

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

Once a week the app compares 7-day average weights and changes calories by 100 kcal only after 2 weeks pointing the same way.

- **ADJ-1 Data rule.** A week needs at least 4 weigh-ins. Fewer → `INSUFFICIENT_DATA`, no change.
- **ADJ-2 Weekly rate** = (previous week average − this week average) / previous week average × 100, in % of body weight. Weeks run Monday to Sunday.
- **ADJ-3 Too slow.** Rate under 0.25% for 2 consecutive weeks → target −100 kcal, unless ADJ-9 (food logging) or ADJ-10 (recomposition) applies first.
- **ADJ-4 At the floor.** If ADJ-3 would go below the CAL-4 floor, calories stay and the step target rises by 1,500 a day instead, flagged `FLOOR_REACHED`.
- **ADJ-5 Too fast.** Rate over 1.0% for 2 consecutive weeks → target +100 kcal.
- **ADJ-6 Recalculate.** When the 7-day average is 2 kg or more below the weight of the last CAL calculation, rerun CAL and MAC from scratch with the new weight. Earlier ±100 kcal adjustments are kept on top.
- **ADJ-7 Diet break.** After 12 consecutive weeks in a deficit, offer 1 to 2 weeks at maintenance (TDEE). The user may decline.

| Case | Weekly averages (kg) | Current target | Expected |
| --- | --- | --- | --- |
| ADJ-a | 95.0, 94.9, 94.8 (rates 0.11%, 0.11%) | M, 2210 kcal | 2110 kcal |
| ADJ-b | 90.0, 89.0, 88.0 (rates 1.11%, 1.12%) | M, 2500 kcal | 2600 kcal |
| ADJ-c | 80.0, 79.6, 79.2 (rates 0.50%, 0.50%) | F, 1700 kcal | no change |
| ADJ-d | 60.0, 59.95, 59.9 (rates 0.08%, 0.08%) | F, 1200 kcal (floor) | 1200 kcal, steps 8,000 → 9,500, `FLOOR_REACHED` |
| ADJ-e | this week has 3 weigh-ins | any | `INSUFFICIENT_DATA` |
| ADJ-f | 95.0, 94.8 (one slow week only) | M, 2210 kcal | no change (needs 2 weeks) |
| ADJ-g | last CAL at 95.0 kg, now 92.9 kg | CAL-A profile | CAL and MAC rerun with 92.9 kg |

**Pace and progress beyond the scale.** Research supports losing about 0.5 to 1% of body weight a week to keep muscle ([Helms et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/)). People who lift with high protein can lose fat and gain lean mass at the same time, so the scale alone can hide progress ([Antonio et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7353221/)). The rules below handle the case of someone who lifts hard 3 to 4 times a week, gets stronger, and sees a flat scale.

- **ADJ-8 Progress signals.** Each week the user can log waist circumference (cm, at the navel, morning, before eating). Every 4 weeks the app asks for optional progress photos. Strength trend comes from PRG logs. The dashboard shows all three next to the weight trend.
- **ADJ-9 Food logging first.** A calorie cut (ADJ-3) needs food logged on at least 5 of the last 7 days. Otherwise there is no change and the app shows `LOG_FOOD_FIRST`: eating more than planned is the most common reason a scale stalls.
- **ADJ-10 Recomposition.** If the scale is flat (ADJ-3 condition) but waist dropped 1.0 cm or more over the same 2 weeks, calories stay and the app shows `RECOMPOSITION` (losing fat while building muscle). Strength gains alone do not count, because they happen without fat loss too.
- **ADJ-11 Pace band.** The allowed band is 0.5 to 1.0% per week. Below 0.25% triggers ADJ-3, above 1.0% triggers ADJ-5, and 0.25 to 0.5% is shown as `SLOW_BUT_OK` with no change.

| Case | Scale (2 weeks) | Waist (2 weeks) | Food logged | Expected |
| --- | --- | --- | --- | --- |
| ADJ-h | 95.0, 94.9, 94.8 | 100.0 → 98.8 cm | 6 of 7 days | no change, `RECOMPOSITION` |
| ADJ-i | 95.0, 94.9, 94.8 | 100.0 → 99.8 cm | 6 of 7 days | 2210 → 2110 kcal (ADJ-3) |
| ADJ-j | 95.0, 94.9, 94.8 | not logged | 3 of 7 days | no change, `LOG_FOOD_FIRST` |
| ADJ-k | 95.0, 94.6, 94.2 (0.42%, 0.42%) | not logged | 7 of 7 days | no change, `SLOW_BUT_OK` |

ADJ-i is Petar's described case if food is logged and the waist isn't shrinking: stronger, flat scale, so calories come down by 100 kcal.
