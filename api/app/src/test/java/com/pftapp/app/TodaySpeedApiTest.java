package com.pftapp.app;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * PERF-6: each request Today makes answers in under 300 ms at the 95th percentile, with a warm API and a year of data
 * for one user: four workouts a week, four food entries and a weight every day.
 */
class TodaySpeedApiTest extends ApiTest {

    private static final int CALLS = 100;
    private static final int WARM_UP_CALLS = 10;
    private static final Duration P95_LIMIT = Duration.ofMillis(300);
    private static final String DAYS_OF_A_YEAR = "generate_series(DATE '2025-12-01', DATE '2026-11-30', INTERVAL '1 day')";

    @BeforeEach
    void aYearOfData() {
        GymApiTest.onboard(api, "petar@mail.com");
        api.put("/api/workouts/" + UUID.randomUUID(), """
                {"date":"2026-12-01","sessionType":"LOWER","finishedAt":"2026-12-01T07:30:00Z",
                 "exercises":[{"exerciseId":"barbell-back-squat","skipped":false,"lastSetRir":2,
                               "sets":[{"loadKg":60,"reps":12},{"loadKg":60,"reps":12}]}]}""");
        seedWorkouts();
        seedWeights();
        seedFood();
    }

    private void seedWorkouts() {
        int workouts = jdbc.sql("""
                INSERT INTO workout (id, user_id, session_date, session_type, finished_at, late, deload, exercises)
                SELECT gen_random_uuid(), w.user_id, day::date, w.session_type, day + INTERVAL '8 hours', false, false, w.exercises
                FROM workout w, %s AS day
                WHERE EXTRACT(ISODOW FROM day) IN (1, 2, 4, 5) AND day::date < DATE '2026-11-30'""".formatted(DAYS_OF_A_YEAR)).update();
        assertThat(workouts).isGreaterThan(200);
    }

    private void seedWeights() {
        int weights = jdbc.sql("""
                INSERT INTO daily_log (user_id, log_date, weight_kg, steps)
                SELECT id, day::date, 95 - EXTRACT(DOY FROM day) / 100, 8000 FROM user_account, %s AS day""".formatted(DAYS_OF_A_YEAR))
                .update();
        assertThat(weights).isEqualTo(365);
    }

    private void seedFood() {
        int entries = jdbc.sql("""
                INSERT INTO food_entry (id, user_id, entry_date, meal_type, kind, ref_id, name_sr, name_en, amount, kcal,
                                        protein_g, fat_g, carbs_g, fiber_g, eaten, allergen_warning)
                SELECT gen_random_uuid(), u.id, day::date, meal, 'FOOD', 'egg', 'Jaje', 'Egg', 100, 155, 13, 11, 1, 0, true, false
                FROM user_account u, %s AS day, unnest(ARRAY['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER']) AS meal""".formatted(DAYS_OF_A_YEAR))
                .update();
        assertThat(entries).isEqualTo(4 * 365);
        jdbc.sql("INSERT INTO food_day (user_id, day_date, from_template) SELECT id, day::date, false FROM user_account, %s AS day"
                .formatted(DAYS_OF_A_YEAR)).update();
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"/api/me", "/api/plan/today", "/api/meals/days/2026-12-01", "/api/progress?range=FOUR_WEEKS"})
    @DisplayName("PERF-6: a Today request answers in under 300 ms at the 95th percentile with a year of data")
    void answersQuickly(String path) {
        for (int call = 0; call < WARM_UP_CALLS; call++) {
            assertThat(api.get(path).statusCode()).isEqualTo(200);
        }

        assertThat(p95(timesOf(path))).isLessThan(P95_LIMIT);
    }

    private List<Duration> timesOf(String path) {
        List<Duration> times = new ArrayList<>();
        for (int call = 0; call < CALLS; call++) {
            long started = System.nanoTime();
            api.get(path);
            times.add(Duration.ofNanos(System.nanoTime() - started));
        }
        return times;
    }

    private static Duration p95(List<Duration> times) {
        return times.stream().sorted().skip((long) Math.ceil(times.size() * 0.95) - 1).findFirst().orElseThrow();
    }
}
