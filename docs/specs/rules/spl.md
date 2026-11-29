# SPL: Weekly gym split

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

The split is a lookup on experience and days per week; beginners lift at most 4 days and any extra days become cardio.

**SPL-1 Split lookup** (FB = full body, U/L = upper/lower, PPL = push/pull/legs)

| Experience | 2 days | 3 days | 4 days | 5 days | 6 days |
| --- | --- | --- | --- | --- | --- |
| beginner | FB-A, FB-B | FB-A, FB-B, FB-A | U, L, U, L | U, L, U, L + 1 cardio | U, L, U, L + 2 cardio |
| intermediate | FB-A, FB-B | FB-A, FB-B, FB-C | U, L, U, L | U, L, Push, Pull, Legs | Push, Pull, Legs, Push, Pull, Legs |
| advanced | FB-A, FB-B | Push, Pull, Legs | U, L, U, L | U, L, Push, Pull, Legs | Push, Pull, Legs, Push, Pull, Legs |

For beginners on a 3-day week, FB-A and FB-B alternate across weeks (week 2 is B, A, B).

**SPL-2 Default weekdays** (user can move days; the rule only sets the default)

| daysPerWeek | Days |
| --- | --- |
| 2 | Mon, Thu |
| 3 | Mon, Wed, Fri |
| 4 | Mon, Tue, Thu, Fri |
| 5 | Mon, Tue, Wed, Fri, Sat |
| 6 | Mon to Sat |

**SPL-3 Rest constraint.** When the user moves days, the same muscle group must not be trained on two consecutive days, and a beginner must not lift more than 2 days in a row. Violations return `SCHEDULE_CONFLICT` with the clashing days.

**SPL-4 Session templates.** Each session type is a list of movement slots, filled from an exercise library by equipment:

- FB: squat pattern, hinge, horizontal push, horizontal pull, vertical push or pull, core.
- U: horizontal push, horizontal pull, vertical push, vertical pull, arms (biceps, triceps).
- L: squat pattern, hinge, single-leg, hamstring curl, calves, core.
- Push: horizontal push, vertical push, incline push, lateral raise, triceps.
- Pull: vertical pull, horizontal pull, rear delt, biceps, back extension.
- Legs: squat pattern, hinge, single-leg, quad isolation, hamstring curl, calves.

| Case | Input | Expected |
| --- | --- | --- |
| SPL-a | beginner, 3 days | Mon FB-A, Wed FB-B, Fri FB-A |
| SPL-b | beginner, 6 days | Mon U, Tue L, Thu U, Fri L + 2 cardio days |
| SPL-c | intermediate, 5 days | Mon U, Tue L, Wed Push, Fri Pull, Sat Legs |
| SPL-d | beginner moves 4-day plan to Mon, Tue, Wed, Thu | `SCHEDULE_CONFLICT` (3 lifting days in a row) |

The cardio days in SPL-b fall on Wed and Sat by default (the first free days after lifting days).
