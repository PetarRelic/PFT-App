# PRG: Progression and deload

> Snapshot exported from the Claude Doc on 28 Nov 2026: https://claude.ai/artifact/4ZU1aBZAMvFqSkLY8vQH8q

Loads progress by double progression: add reps inside the range, then add weight and drop back to the bottom of the range.

- **PRG-1 Add weight** when every set of an exercise reached the top of its rep range and the last set's reported RIR is at or above the bottom of the user's target RIR. Next session: load + increment, target reps = bottom of range.
- **PRG-2 Increments.** Upper-body compound +2.5 kg. Lower-body compound +5 kg for beginners, +2.5 kg otherwise. Isolation +1 kg (user can set their gym's smallest step).
- **PRG-3 Add reps** when PRG-1 is not met and no set fell below the bottom of the range: same load, target is +1 rep on each set that was below the top.
- **PRG-4 Reduce load** when a set fell below the bottom of the range in 2 consecutive sessions of that exercise: load × 0.9, rounded down to 2.5 kg. One bad session alone changes nothing.
- **PRG-5 Stall** = no load or rep increase on an exercise for 3 consecutive sessions.
- **PRG-6 Deload.** Intermediate and advanced: every 6th week is a deload. Anyone: deload next week when 2 or more exercises are stalled. A deload week keeps the exercises, halves the sets (rounded up), multiplies load by 0.9 (rounded down to 2.5 kg) and adds 2 to target RIR. After a deload, the 6-week count restarts.

**PRG-7 Logging.** A session can be logged live or all at once after training, up to the end of the next day. The log form is pre-filled with the planned exercises, loads and target reps, so the user only corrects what differed. RIR is asked once per exercise, for the last set only, and is optional. When RIR is missing, PRG-1 checks reps only. A session logged later than the next day still counts for history but not for PRG-1 to PRG-6.

| Case | Log | Expected |
| --- | --- | --- |
| PRG-h | Squat, beginner, 8 to 12: 60 kg, 12, 12, RIR not given, logged 3 hours after training | 65 kg, target 8 reps (reps-only check) |
| PRG-i | Same log entered 2 days later | history saved; next session unchanged at 60 kg, `LATE_LOG` |

| Case | Exercise, experience, range | Last session | Expected next session |
| --- | --- | --- | --- |
| PRG-a | Bench press, intermediate, 6 to 10 | 60 kg: 10, 10, 10, last RIR 1 | 62.5 kg, target 6 reps |
| PRG-b | Squat, beginner, 8 to 12 | 60 kg: 12, 12, last RIR 2 | 65 kg, target 8 reps |
| PRG-c | Squat, beginner, 8 to 12 | 60 kg: 12, 12, last RIR 0 | 60 kg, target 12, 12 (RIR too low to add weight) |
| PRG-d | Bench press, intermediate, 6 to 10 | 60 kg: 10, 9, 8 | 60 kg, target 10, 10, 9 |
| PRG-e | Row, intermediate, 6 to 10 | 60 kg: 7, 6, 5 (first time below range) | 60 kg, target 8, 7, 6 |
| PRG-f | Row, intermediate, 6 to 10 | 60 kg: 7, 6, 5 again in the next session | 52.5 kg (54 rounded down), target 6 reps |
| PRG-g | Intermediate, week 6 | Bench was 3 sets at 62.5 kg | Deload: 2 sets at 55 kg (56.25 rounded down), target RIR 3 to 5 |

PRG-e uses PRG-3 for sets that were at or above 6 and aims the set at 5 back to the bottom of the range (6); it is the first strike for PRG-4.
