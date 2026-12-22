package com.pftapp.app;

import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/** Download my data (docs/specs/release.md, PRIV-01, DAT-11) on Tuesday 1 Dec 2026. */
class PrivacyApiTest extends ApiTest {

    private static final String EXPORT = "/api/me/export";
    private static final String SQUAT_WORKOUT = """
            {"date":"2026-12-01","sessionType":"LOWER","finishedAt":"2026-12-01T07:30:00Z",
             "exercises":[{"exerciseId":"barbell-back-squat","skipped":false,"lastSetRir":2,
                           "sets":[{"loadKg":60,"reps":12},{"loadKg":60,"reps":12}]}]}""";

    @BeforeEach
    void onboarded() {
        onboard("petar@mail.com");
    }

    private void onboard(String email) {
        api.signUp(email, "squat-every-day");
        api.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""");
        api.put("/api/profile/goal", "{\"goalWeightKg\":85,\"pace\":\"THREE_QUARTERS_PERCENT\"}");
        api.put("/api/profile/training", """
                {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""");
        api.put("/api/profile/food", """
                {"dietType":"OMNIVORE","allergies":[],"dislikedGroups":["FISH"],"mealsPerDay":4,"carbStyle":"LOW_CARB"}""");
        api.put("/api/profile/health", "{\"conditions\":[],\"acceptedDisclaimerVersion\":1}");
        api.post("/api/onboarding/completion", "");
    }

    @Test
    @DisplayName("DAT-11, PRIV-01b: the export is a JSON download named with today's date and never cached")
    void downloadHeaders() {
        HttpResponse<String> response = api.get(EXPORT);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/json"));
        assertThat(response.headers().firstValue("Content-Disposition"))
                .contains("attachment; filename=\"pft-export-2026-12-01.json\"");
        assertThat(response.headers().firstValue("Cache-Control")).hasValueSatisfying(
                value -> assertThat(value).contains("no-store"));
    }

    @Test
    @DisplayName("PRIV-01c, PRIV-01g, PRIV-01l: the export holds my answers, targets and everything I logged, in readable values")
    void exportsEverything() throws JSONException {
        api.put("/api/workouts/" + UUID.randomUUID(), SQUAT_WORKOUT);
        api.put("/api/progress/days/2026-12-01", "{\"weightKg\":94.2,\"waistCm\":101,\"steps\":9000,"
                + "\"sleepHours\":7.25,\"sleepQuality\":4}");
        api.post("/api/meals/days/2026-12-01/entries", """
                {"mealType":"BREAKFAST","kind":"FOOD","refId":"egg","amount":120,"eaten":true}""");
        api.post("/api/my-meals", """
                {"name":"Tortilla breakfast","mealTypes":["BREAKFAST"],"ingredients":[{"foodId":"egg","grams":120}]}""");

        JSONObject export = new JSONObject(api.get(EXPORT).body());

        assertEquals("""
                {"formatVersion":1,"exportedAt":"2026-12-01T08:00:00Z",
                 "account":{"email":"petar@mail.com"},
                 "profile":{"body":{"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95},
                            "goal":{"goalWeightKg":85,"pace":"THREE_QUARTERS_PERCENT"},
                            "food":{"carbStyle":"LOW_CARB","dislikedGroups":["FISH"]},
                            "health":{"conditions":[],"disclaimerVersion":1,"disclaimerAcceptedAt":"2026-12-01T08:00:00Z"},
                            "planDate":"2026-12-01","planStart":"2026-12-01"},
                 "trainingSchedule":{"movedDays":[],"followPlan":true},
                 "workouts":[{"date":"2026-12-01","sessionType":"LOWER",
                              "exercises":[{"exerciseId":"barbell-back-squat","sets":[{"loadKg":60,"reps":12},
                                                                                     {"loadKg":60,"reps":12}]}]}],
                 "dailyLogs":[{"date":"2026-12-01","weightKg":94.2,"waistCm":101,"steps":9000,"sleepHours":7.25,"sleepQuality":4}],
                 "planChanges":[],
                 "foodEntries":[{"date":"2026-12-01","mealType":"BREAKFAST","kind":"FOOD","refId":"egg","amount":120.0,
                                 "eaten":true}],
                 "myMeals":[{"name":"Tortilla breakfast","mealTypes":["BREAKFAST"],
                             "ingredients":[{"foodId":"egg","grams":120}]}],
                 "mealTemplates":[],
                 "ownExercises":[]}""", export, false);
        assertThat(export.getJSONObject("account").getString("createdAt")).isEqualTo("2026-12-01T08:00:00Z");
        assertThat(export.getJSONObject("targets").getInt("targetKcal")).isPositive();
        assertThat(export.getJSONArray("myMeals").getJSONObject(0).getJSONArray("ingredients").getJSONObject(0)
                .getString("nameEn")).isNotBlank();
    }

    @Test
    @DisplayName("PRIV-01d: no password hash, session or login data is in the export")
    void leavesOutSecurityData() {
        String body = api.get(EXPORT).body();

        assertThat(body).doesNotContainIgnoringCase("password").doesNotContain("$argon2")
                .doesNotContain(api.refreshCookie()).doesNotContain(api.accessToken());
    }

    @Test
    @DisplayName("PRIV-01e: the export holds only the signed-in user's data")
    void onlyMyData() throws JSONException {
        api.post("/api/meals/days/2026-12-01/entries", """
                {"mealType":"LUNCH","kind":"FOOD","refId":"egg","amount":100,"eaten":true}""");
        api = new ApiClient(port());
        onboard("ana@mail.com");

        JSONObject export = new JSONObject(api.get(EXPORT).body());

        assertThat(export.getJSONObject("account").getString("email")).isEqualTo("ana@mail.com");
        assertThat(export.getJSONArray("foodEntries").length()).isZero();
        assertThat(export.toString()).doesNotContain("petar@mail.com");
    }

    @Test
    @DisplayName("DAT-11: the export needs a signed-in user")
    void needsLogin() {
        api.useAccessToken(null);

        assertThat(api.get(EXPORT).statusCode()).isEqualTo(401);
    }

    @Test
    @DisplayName("PRIV-01i: a year of daily use is exported in under 2 s")
    void yearOfData() throws JSONException {
        UUID user = jdbc.sql("SELECT id FROM user_account").query(UUID.class).single();
        LocalDate day = LocalDate.of(2025, 12, 1);
        for (int i = 0; i < 365; i++) {
            LocalDate date = day.plusDays(i);
            jdbc.sql("INSERT INTO daily_log (user_id, log_date, weight_kg) VALUES (?, ?, 95) ON CONFLICT DO NOTHING")
                    .params(user, date).update();
            for (int entry = 0; entry < 6; entry++) {
                jdbc.sql("""
                                INSERT INTO food_entry (id, user_id, entry_date, meal_type, kind, ref_id, name_sr, name_en,
                                    amount, kcal, protein_g, fat_g, carbs_g, fiber_g, eaten, allergen_warning)
                                VALUES (?, ?, ?, 'LUNCH', 'FOOD', 'egg', 'Jaje', 'Egg', 100, 143, 12.6, 9.5, 0.7, 0, true, false)""")
                        .params(UUID.randomUUID(), user, date).update();
            }
            if (i % 2 == 0) {
                jdbc.sql("""
                                INSERT INTO workout (id, user_id, session_date, session_type, finished_at, late, deload, exercises)
                                VALUES (?, ?, ?, 'LOWER', now(), false, false, CAST(? AS jsonb))""")
                        .params(UUID.randomUUID(), user, date, """
                                [{"exerciseId":"barbell-back-squat","skipped":false,"sets":[{"loadKg":60,"reps":12}]}]""")
                        .update();
            }
        }
        api.get(EXPORT);

        long start = System.nanoTime();
        HttpResponse<String> response = api.get(EXPORT);
        Duration took = Duration.ofNanos(System.nanoTime() - start);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(new JSONObject(response.body()).getJSONArray("foodEntries").length()).isEqualTo(365 * 6);
        assertThat(took).isLessThan(Duration.ofSeconds(2));
    }
}
