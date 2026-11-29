# VAL: Inputs and validation

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

A plan is generated only from a valid profile; any failing rule returns a named error and no plan.

| Field | Type and unit | Allowed range | Notes |
| --- | --- | --- | --- |
| sex | male / female | required | Selects the BMR constant. |
| age | integer, years | 18 to 80 | Under 18 is refused (VAL-1). |
| heightCm | number, cm | 130 to 230 |  |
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
