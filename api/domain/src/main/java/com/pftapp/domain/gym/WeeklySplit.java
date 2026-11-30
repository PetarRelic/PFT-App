package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

import static com.pftapp.domain.gym.SessionType.CARDIO;
import static com.pftapp.domain.gym.SessionType.FULL_BODY_A;
import static com.pftapp.domain.gym.SessionType.FULL_BODY_B;
import static com.pftapp.domain.gym.SessionType.FULL_BODY_C;
import static com.pftapp.domain.gym.SessionType.LEGS;
import static com.pftapp.domain.gym.SessionType.LOWER;
import static com.pftapp.domain.gym.SessionType.PULL;
import static com.pftapp.domain.gym.SessionType.PUSH;
import static com.pftapp.domain.gym.SessionType.UPPER;
import static java.time.DayOfWeek.FRIDAY;
import static java.time.DayOfWeek.MONDAY;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.THURSDAY;
import static java.time.DayOfWeek.TUESDAY;
import static java.time.DayOfWeek.WEDNESDAY;

/** The weekly split (SPL-1) and its default weekdays (SPL-2). */
public final class WeeklySplit {

    private static final List<SessionType> UPPER_LOWER = List.of(UPPER, LOWER, UPPER, LOWER);
    private static final List<SessionType> PUSH_PULL_LEGS_TWICE = List.of(PUSH, PULL, LEGS, PUSH, PULL, LEGS);
    private static final List<SessionType> UPPER_LOWER_PUSH_PULL_LEGS = List.of(UPPER, LOWER, PUSH, PULL, LEGS);

    private static final Map<Integer, List<DayOfWeek>> DEFAULT_DAYS = Map.of(
            2, List.of(MONDAY, THURSDAY),
            3, List.of(MONDAY, WEDNESDAY, FRIDAY),
            4, List.of(MONDAY, TUESDAY, THURSDAY, FRIDAY),
            5, List.of(MONDAY, TUESDAY, WEDNESDAY, FRIDAY, SATURDAY),
            6, List.of(MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY));

    /** SPL-2. */
    public static List<DayOfWeek> defaultDays(int daysPerWeek) {
        List<DayOfWeek> days = DEFAULT_DAYS.get(daysPerWeek);
        if (days == null) {
            throw new IllegalArgumentException("Training days must be 2 to 6, was " + daysPerWeek);
        }
        return days;
    }

    /** SPL-1, GYM-01f, GYM-01g: the session types of a week, in order. */
    public List<SessionType> sessions(Experience experience, int daysPerWeek, int weekNumber) {
        return switch (experience) {
            case BEGINNER -> beginner(daysPerWeek, weekNumber);
            case INTERMEDIATE -> intermediate(daysPerWeek);
            case ADVANCED -> advanced(daysPerWeek);
        };
    }

    /** GYM-06a: the sessions of a week on the chosen weekdays, in weekday order. */
    public List<ScheduledSession> schedule(Experience experience, List<DayOfWeek> trainingDays, int weekNumber) {
        List<DayOfWeek> days = trainingDays.stream().sorted().toList();
        List<SessionType> types = sessions(experience, days.size(), weekNumber);
        return IntStream.range(0, days.size()).mapToObj(i -> new ScheduledSession(days.get(i), types.get(i))).toList();
    }

    private static List<SessionType> beginner(int days, int weekNumber) {
        return switch (days) {
            case 2 -> List.of(FULL_BODY_A, FULL_BODY_B);
            case 3 -> weekNumber % 2 == 1 ? List.of(FULL_BODY_A, FULL_BODY_B, FULL_BODY_A)
                    : List.of(FULL_BODY_B, FULL_BODY_A, FULL_BODY_B);
            case 4 -> UPPER_LOWER;
            case 5 -> List.of(UPPER, LOWER, CARDIO, UPPER, LOWER);
            case 6 -> List.of(UPPER, LOWER, CARDIO, UPPER, LOWER, CARDIO);
            default -> throw outOfRange(days);
        };
    }

    private static List<SessionType> intermediate(int days) {
        return switch (days) {
            case 2 -> List.of(FULL_BODY_A, FULL_BODY_B);
            case 3 -> List.of(FULL_BODY_A, FULL_BODY_B, FULL_BODY_C);
            case 4 -> UPPER_LOWER;
            case 5 -> UPPER_LOWER_PUSH_PULL_LEGS;
            case 6 -> PUSH_PULL_LEGS_TWICE;
            default -> throw outOfRange(days);
        };
    }

    private static List<SessionType> advanced(int days) {
        return switch (days) {
            case 2 -> List.of(FULL_BODY_A, FULL_BODY_B);
            case 3 -> List.of(PUSH, PULL, LEGS);
            case 4 -> UPPER_LOWER;
            case 5 -> UPPER_LOWER_PUSH_PULL_LEGS;
            case 6 -> PUSH_PULL_LEGS_TWICE;
            default -> throw outOfRange(days);
        };
    }

    private static IllegalArgumentException outOfRange(int days) {
        return new IllegalArgumentException("Training days must be 2 to 6, was " + days);
    }
}
