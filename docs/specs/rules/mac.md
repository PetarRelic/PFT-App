# MAC: Macros

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

Protein is set first and kept high to protect muscle, fat gets a fixed share with a minimum, and carbs fill the rest.

- **MAC-1 Reference weight** = min(weightKg, 25 × (heightCm/100)²). Above BMI 25, protein and fat are based on the weight at BMI 25, so very heavy users don't get an unrealistic protein target.
- **MAC-2 Protein** = 2.0 g × reference weight. 4 kcal per gram.
- **MAC-3 Fat** = max(25% of target kcal / 9, 0.6 g × reference weight). 9 kcal per gram.
- **MAC-4 Carbs** = (target kcal − protein kcal − fat kcal) / 4. Computed from unrounded protein and fat.
- **MAC-5 Guard.** If carbs come out under 50 g, protein drops to 1.6 g × reference weight and carbs are recalculated; if still under 50 g, keep the result and flag `LOW_CARB`.
- **MAC-6 Meals.** Default 4 meal slots a day (user may pick 3 to 5). Each slot gets an even share of calories and protein as a guide only; the daily total is what counts. A slot budget under 25 g protein flags `LOW_PROTEIN_MEAL`.
- **MAC-7 Fiber** = 14 g per 1,000 kcal of target. **Water** = 35 ml × weightKg.
- Grams round half away from zero (280.5 → 281).

| Case | From | Reference weight | Protein (g) | Fat (g) | Carbs (g) | Per meal (4) | Fiber (g) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MAC-A | CAL-A, 180 cm, 95 kg, 2210 kcal | 81.0 | 162 | 61 | 252 | 552.5 kcal, 40.5 g protein | 31 |
| MAC-B | CAL-B, 165 cm, 70 kg, 1580 kcal | 68.06 | 136 | 44 | 160 | 395 kcal, 34.0 g protein | 22 |
| MAC-C | CAL-C, 155 cm, 60 kg, 1200 kcal | 60.0 | 120 | 36 (minimum applied) | 99 | 300 kcal, 30.0 g protein | 17 |

MAC-C shows the fat minimum winning: 25% of 1200 kcal is only 33.3 g, below 0.6 × 60 = 36 g.

**Diet style and training days.** The user can change how the same calories are spread out, without changing the weekly total.

- **MAC-8 Carb style.** `balanced` (default) uses MAC-3 and MAC-4. `lowCarb` sets carbs to 1.0 g × reference weight on rest days and 1.5 g × reference weight on training days. Protein stays as MAC-2; fat is the remainder, but never below the MAC-3 minimum.
- **MAC-9 Training-day shift** (lowCarb only). Training days get the extra carb kcal: target + 2 × reference weight. Rest days give it back: target − (training days × 2 × reference weight) / rest days. The weekly total stays 7 × target. Macros use unrounded day kcal; the shown kcal rounds to 10.
- **MAC-10 Shift guard.** If a rest day would fall below the CAL-4 floor, there is no shift: every day gets the target, and the output carries `SHIFT_LIMITED`. Carbs still follow MAC-8.
- The style can be changed at any time and applies from the next day.

| Case | Profile | Day | kcal | Protein (g) | Carbs (g) | Fat (g) | Flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MAC-D | CAL-A, lowCarb, 4 training days | training | 2370 (2372) | 162 | 122 | 138 | none |
| MAC-D | same | rest | 1990 (1994) | 162 | 81 | 114 | none |
| MAC-E | CAL-C, lowCarb, 3 training days | training | 1200 | 120 | 90 | 40 | `SHIFT_LIMITED` |
| MAC-E | same | rest | 1200 | 120 | 60 | 53 | `SHIFT_LIMITED` |

MAC-D check: 4 × 2372 + 3 × 1994 = 15,470 = 7 × 2210. In MAC-E the rest day would be 1200 − 3 × 120 / 4 = 1110 kcal, below the 1,200 floor.

## Added for milestone 2 (29 Nov 2026, Claude, for Petar's review)

Extra cases for rules that had no worked example. Macros take the rounded CAL target as input (as in MAC-A to MAC-E).

| Case | Input | Expected |
| --- | --- | --- |
| MAC-5a | male, 200 cm, 120 kg (reference 100 kg), 1500 kcal, balanced | protein 2.0 g/kg gives 40 g carbs, so protein drops to 160 g; fat 60 g, carbs 80 g, no flag |
| MAC-5b | female, 190 cm, 100 kg (reference 90.25 kg), 1200 kcal, balanced | still under 50 g after the drop: protein 144 g, fat 54 g, carbs 34 g, `LOW_CARB` |
| MAC-6a | MAC-C with 5 meal slots | 240 kcal and 24.0 g protein per meal, `LOW_PROTEIN_MEAL` |
| MAC-6b | meal slots 2 or 6 | refused (3 to 5 only) |
| MAC-7a | MAC-A, 95 kg | water 3,325 ml |

- **MAC-6 rounding.** The per-meal guide is shown to 0.1 (kcal and grams). **\[ASSUMPTION\]**
- **MAC-8 fat minimum.** "The MAC-3 minimum" means 0.6 g × reference weight. **\[ASSUMPTION\]**
