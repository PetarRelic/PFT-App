# VAL: Inputs and validation

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

A plan is generated only from a valid profile; any failing rule returns a named error and no plan.

| Field | Type and unit | Allowed range | Notes |
| --- | --- | --- | --- |
| sex | male / female | required | Selects the BMR constant. |
| age | integer, years | 18 to 80 | Under 18 is refused (VAL-1). |
| heightCm | number, cm | 100 to 250 | Petar, 29 Nov 2026 |
| weightKg | number, kg | 35 to 300 | Latest weigh-in. |
| activityLevel | sedentary / light / moderate / very / extra | required | Daily life outside planned workouts. See CAL-2. |
| experience | beginner / intermediate / advanced | required | See SPL-1. |
| daysPerWeek | integer | 2 to 6 | Gym days the user can commit to. |
| sessionMinutes | integer, minutes | 30 to 120 | Caps exercises per session (EXP-4). |
| goalWeightKg | number, kg | optional | Must be below weightKg and give BMI 18.5 or more. |

**Validation rules**

- **VAL-1** Age under 18 → error `UNDERAGE`.
- **VAL-2** Any field outside its range → error `OUT_OF_RANGE` naming the field.
- **VAL-3** BMI below 18.5 (weightKg / (heightCm/100)²) → error `UNDERWEIGHT`; no deficit plan is offered.
- **VAL-4** User flags pregnancy, breastfeeding, a diagnosed eating disorder, or kidney disease → error `NEEDS_PROFESSIONAL`.
- **VAL-5** goalWeightKg giving BMI under 18.5 → error `GOAL_TOO_LOW`.

| Case | Input | Expected |
| --- | --- | --- |
| VAL-1a | age 17 | `UNDERAGE` |
| VAL-3a | 170 cm, 52 kg (BMI 17.99) | `UNDERWEIGHT` |
| VAL-3b | 170 cm, 53.5 kg (BMI 18.51) | valid |
| VAL-5a | 180 cm, goal 58 kg (BMI 17.90) | `GOAL_TOO_LOW` |

## Added for milestone 2 (29 Nov 2026, Claude, for Petar's review)

These close gaps the tests need. Each one is marked **\[ASSUMPTION\]** until Petar confirms it.

- **VAL-6 All errors at once.** Validation returns every failing rule together, so the questionnaire can mark every wrong field in one go. An age under 18 gives only `UNDERAGE`, not also `OUT_OF_RANGE` for age. **\[ASSUMPTION\]**
- **VAL-7 Boundaries are inclusive.** Age 18 and 80, height 100 and 250 cm, and so on are valid. **\[ASSUMPTION\]**
- **VAL-8 BMI rules need a valid height and weight.** VAL-3 and VAL-5 are checked only when height and weight are inside their ranges. **\[ASSUMPTION\]**
- **VAL-9 Goal must be below current weight.** A goalWeightKg equal to or above weightKg gives `OUT_OF_RANGE` naming goalWeightKg. **\[ASSUMPTION\]**

| Case | Input | Expected |
| --- | --- | --- |
| VAL-1b | age 18 | valid |
| VAL-2a | age 81 | `OUT_OF_RANGE` age |
| VAL-2b | height 99 cm | `OUT_OF_RANGE` heightCm |
| VAL-2c | 7 days a week | `OUT_OF_RANGE` daysPerWeek |
| VAL-2d | session 25 min | `OUT_OF_RANGE` sessionMinutes |
| VAL-2e | weight 301 kg | `OUT_OF_RANGE` weightKg (and no BMI check) |
| VAL-4a | pregnancy flagged | `NEEDS_PROFESSIONAL` |
| VAL-6a | age 17 and height 99 cm | `UNDERAGE` and `OUT_OF_RANGE` heightCm |
| VAL-9a | weight 90 kg, goal 90 kg | `OUT_OF_RANGE` goalWeightKg |

**Ranges agreed with the product spec (Petar, 29 Nov 2026):** height 100 to 250 cm, 2 to 6 training days, sessions of 30 to 120 minutes.
