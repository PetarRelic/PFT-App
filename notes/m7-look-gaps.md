# Milestone 7: the app next to the mock-ups (LOOK-3)

The five approved mock-ups (https://claude.ai/artifact/G5MZn6DaW9JBsMu6gYP36F) compared with the app at 390 px, light and dark, on 30 Nov 2026. The app's screenshots are in `notes/m7-screens/` (`today`, `workout`, `meals`, `progress`, `onboarding`, each `-light` and `-dark`). Open the mock-up canvas next to them to sign off.

## Fixed in this milestone

| Screen | Difference | Fix |
| --- | --- | --- |
| All | Big header with tagline; tabs as text at the top | Slim header (PFT, language, theme) and a bottom tab bar with icons (LOOK-1, LOOK-2) |
| Today | No date line, ring, macro bars, meals list or quick weight | Built as in the mock-up (HOME-01a to HOME-01f) |
| Today | Workout card without "2 of 4", length or weight badge | Added (HOME-01d) |
| Workout | Ticks drawn as a ✓ character | Stroke check icon, as in the mock-up |
| Workout | Skip and Next exercise scrolled away below the exercise list | Pinned to the bottom of the screen, as in the mock-up |
| All | Carbs text and the focus ring below contrast limits | Carbs #8F5D00 in light, new focus colour #DD4E14 (A11Y-2) |

## Kept on purpose (cosmetic, no change needed)

- **Today, workout card.** It still lists the session's exercises and "Log my own workout", because HOME-01d keeps the milestone 4 card. The card is taller than in the mock-up, so the meals list starts below the first screen. See the question below.
- **Workout, Swap.** Sits under the exercise name instead of to its right, because its list of alternatives opens right below it.
- **Workout, badge wording.** "Kept on this phone" instead of "Saved offline" (the milestone 4 wording, WRK-2).
- **Meals, top.** Date arrows, "My meals" and "Save as training day template" from milestone 6 instead of the single template button; the calories bar is one colour, not one shade per meal.
- **Meals and Today, food names.** Shown in the app's language; the mock-up mixed Serbian names into the English screen.
- **Progress.** "Log" button from milestone 5 next to the title; the "Plan check" and "Last week" cards appear once there is enough data.
- **Language switch.** "Srpski" or "English" in the slim header instead of "SR · EN" next to the title (LOOK-2).

## A behaviour question for Petar

- **Compact workout card on Today?** The mock-up shows only the session name, "5 exercises · about 60 min", the badge and Start, without the list of exercises. A compact card brings the meals list onto the first screen. The full list stays one tap away on Start and on the Plan tab. This changes what Today shows, so it is your call; nothing is changed yet.
