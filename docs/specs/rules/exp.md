# EXP: Exercise prescription

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

Sets, reps, rest and effort depend on experience and on whether the exercise is a compound or isolation movement.

**EXP-1 and EXP-2 Prescription table** (RIR = reps in reserve, how many more reps the user could have done)

| Experience | Compound reps | Isolation reps | Sets per exercise | Target RIR | Weekly sets per muscle |
| --- | --- | --- | --- | --- | --- |
| beginner | 8 to 12 | 12 to 15 | 2 | 2 to 3 | 8 to 10 |
| intermediate | 6 to 10 | 10 to 15 | 3 | 1 to 3 | 10 to 14 |
| advanced | 5 to 8 | 10 to 15 | 3 to 4 (4 on the first slot) | 0 to 2 | 12 to 18 |

**EXP-3 Rest.** Compound: 120 to 180 s. Isolation: 60 to 90 s.

**EXP-4 Exercises per session** = floor((sessionMinutes − 10) / 10), clamped to 3..8. The 10 minutes are warm-up. Slots from SPL-4 are dropped from the end of the list when the cap is lower than the template.

| Case | sessionMinutes | Exercises |
| --- | --- | --- |
| EXP-a | 30 | 3 (clamped up from 2) |
| EXP-b | 45 | 3 |
| EXP-c | 60 | 5 |
| EXP-d | 90 | 8 |
| EXP-e | 120 | 8 (clamped down from 11) |

**EXP-5 Weekly volume check.** After building the week, sets per muscle group are summed (a compound counts fully for its primary muscle, half for secondary). Below the range adds a set to that muscle's first slot; above it removes a set from the last slot. The result must land in range or flag `VOLUME_OUT_OF_RANGE`.

**EXP-6 Cardio and steps.** Daily step target 8,000 by default. Cardio days (SPL-1) are 30 minutes at an easy, conversational pace (zone 2). No cardio target is raised before the user has logged 2 weeks of steps.
