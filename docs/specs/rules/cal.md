# CAL: Calorie target

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

Daily target = TDEE minus a deficit set by the pace the user picks (0.5, 0.75 or 1.0% of body weight a week), capped at 25% of TDEE and never below a safety floor.

**CAL-1 BMR (Mifflin-St Jeor)**

```latex
BMR = 10 \cdot weightKg + 6.25 \cdot heightCm - 5 \cdot age + s, \quad s = +5 \text{ (male)}, \; -161 \text{ (female)}
```

**CAL-2 TDEE** = BMR × activity multiplier.

| activityLevel | Description | Multiplier |
| --- | --- | --- |
| sedentary | Desk job, little walking | 1.2 |
| light | Light activity 1 to 3 days a week | 1.375 |
| moderate | Moderate activity 3 to 5 days a week | 1.55 |
| very | Hard activity 6 to 7 days a week | 1.725 |
| extra | Physical job plus hard training | 1.9 |

**CAL-3 Deficit** = min(pace / 100 × weightKg × 7700 / 7, 0.25 × TDEE). `pace` is picked at goal setting: 0.5, 0.75 or 1.0 (% of body weight per week), default 0.5. 7700 kcal is about 1 kg of body fat. When the 25% cap wins, the output carries `PACE_CAPPED`.

**CAL-4 Floor.** Target = max(TDEE − deficit, floor), where floor is 1,500 kcal for male and 1,200 kcal for female. When the floor wins, the output carries the flag `FLOOR_APPLIED`.

**CAL-5 Expected loss** (shown to the user, informational): kg per week = (TDEE − target) × 7 / 7700, rounded to 0.01.

| Case | Sex, age, height, weight, activity, pace | BMR | TDEE | Deficit | Target (kcal) | Flags | Expected loss (kg/wk) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CAL-A | M, 35, 180 cm, 95 kg, moderate, 0.75 | 1905 | 2952.75 | 738.19 (capped from 783.75) | 2210 | `PACE_CAPPED` | 0.67 |
| CAL-B | F, 28, 165 cm, 70 kg, light, 0.5 | 1430.25 | 1966.59 | 385.00 | 1580 | none | 0.35 |
| CAL-C | F, 60, 155 cm, 60 kg, sedentary, 0.5 | 1107.75 | 1329.30 | 330.00 | 1200 | `FLOOR_APPLIED` | 0.12 |
| CAL-D | M, 30, 190 cm, 160 kg, extra, 0.5 | 2642.5 | 5020.75 | 880.00 | 4140 | none | 0.80 |

Expected loss uses the deficit actually applied after the cap and floor, with the unrounded target: CAL-A is 738.19 × 7 / 7700 = 0.671, CAL-C is (1329.30 − 1200) × 7 / 7700 = 0.118. Tests compare intermediate values to 2 decimals.
