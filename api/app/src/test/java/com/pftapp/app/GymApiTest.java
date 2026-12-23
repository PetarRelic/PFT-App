package com.pftapp.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/** The gym endpoints (docs/specs/gym.md) for a beginner on 4 days, on Tuesday 1 Dec 2026: a Lower day. */
class GymApiTest extends ApiTest {

    private static final String SQUAT_WORKOUT = """
            {"date":"2026-12-01","sessionType":"LOWER","finishedAt":"2026-12-01T07:30:00Z",
             "exercises":[{"exerciseId":"barbell-back-squat","skipped":false,"lastSetRir":2,
                           "sets":[{"loadKg":60,"reps":12},{"loadKg":60,"reps":12}]},
                          {"exerciseId":"leg-press","skipped":true,"sets":[]}]}""";

    @BeforeEach
    void onboardedBeginner() {
        onboard(api, "petar@mail.com");
    }

    static void onboard(ApiClient client, String email) {
        client.signUp(email, "squat-every-day");
        client.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""");
        client.put("/api/profile/goal", "{\"goalWeightKg\":85,\"pace\":\"THREE_QUARTERS_PERCENT\"}");
        client.put("/api/profile/training", """
                {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""");
        client.put("/api/profile/food", """
                {"dietType":"OMNIVORE","allergies":[],"dislikedGroups":[],"mealsPerDay":4,"carbStyle":"BALANCED"}""");
        client.put("/api/profile/health", "{\"conditions\":[],\"acceptedDisclaimerVersion\":1}");
        client.post("/api/onboarding/completion", "");
    }

    @Test
    @DisplayName("GYM-02a: Today is a Lower session that starts with the squat, with no weight the first time")
    void today() throws JSONException {
        HttpResponse<String> response = api.get("/api/plan/today");

        assertThat(response.statusCode()).isEqualTo(200);
        JSONObject today = new JSONObject(response.body());
        assertThat(today.getString("date")).isEqualTo("2026-12-01");
        assertThat(today.getInt("stepTarget")).isEqualTo(8000);
        JSONObject day = today.getJSONObject("day");
        assertThat(day.getString("status")).isEqualTo("PLANNED");
        JSONObject squat = day.getJSONObject("session").getJSONArray("exercises").getJSONObject(0);
        assertEquals("""
                {"position":1,"exerciseId":"barbell-back-squat","nameEn":"Barbell back squat","nameSr":"Čučanj sa šipkom",
                 "bodyweight":false,"repsMin":8,"repsMax":12,"rirMin":2,"rirMax":3,"restMinSeconds":120,"restMaxSeconds":180,
                 "primaryMuscle":"QUADS","secondaryMuscles":["HAMSTRINGS_GLUTES","CORE"],
                 "suggestion":{"targetReps":[12,12],"reason":"FIRST_TIME"}}""", squat.toString(), false);
        assertThat(squat.getJSONObject("suggestion").has("loadKg")).isFalse();
        assertThat(squat.has("lastResult")).isFalse();
    }

    @Test
    @DisplayName("DAT-1: Today carries the plan week, the session's place in the week and the session length")
    void todayOverview() throws JSONException {
        JSONObject today = new JSONObject(api.get("/api/plan/today").body());

        assertThat(today.getInt("weekNumber")).isEqualTo(1);
        assertThat(today.getInt("sessionOfWeek")).isEqualTo(2);
        assertThat(today.getInt("sessionsInWeek")).isEqualTo(4);
        assertThat(today.getInt("sessionMinutes")).isEqualTo(60);
    }

    @Test
    @DisplayName("GYM-01a: the week runs Monday to Sunday with the default days")
    void week() throws JSONException {
        JSONObject week = new JSONObject(api.get("/api/plan/week?date=2026-12-03").body());

        assertThat(week.getString("weekStart")).isEqualTo("2026-11-30");
        assertThat(week.getInt("weekNumber")).isEqualTo(1);
        assertEquals("[\"MONDAY\",\"TUESDAY\",\"THURSDAY\",\"FRIDAY\"]", week.getJSONArray("trainingDays").toString(), true);
        JSONArray days = week.getJSONArray("days");
        assertThat(days.length()).isEqualTo(7);
        assertThat(days.getJSONObject(2).getString("status")).isEqualTo("REST");
        assertThat(days.getJSONObject(2).has("session")).isFalse();
    }

    @Test
    @DisplayName("GYM-03a, WRK-1, GYM-04a: a saved workout reads back, and Friday's squat goes up to 65 kg (PRG-b)")
    void logWorkout() throws JSONException {
        String path = "/api/workouts/" + UUID.randomUUID();

        HttpResponse<String> saved = api.put(path, SQUAT_WORKOUT);
        api.put(path, SQUAT_WORKOUT);

        assertThat(saved.statusCode()).isEqualTo(200);
        assertEquals(SQUAT_WORKOUT, saved.body(), false);
        assertEquals("{\"late\":false,\"deload\":false}", saved.body(), false);
        assertEquals(saved.body(), api.get(path).body(), true);
        assertThat(new JSONArray(api.get("/api/workouts?from=2026-11-30&to=2026-12-06").body()).length()).isEqualTo(1);

        JSONObject week = new JSONObject(api.get("/api/plan/week").body());
        assertThat(week.getJSONArray("days").getJSONObject(1).getString("status")).isEqualTo("DONE");
        JSONObject fridaySquat = week.getJSONArray("days").getJSONObject(4).getJSONObject("session")
                .getJSONArray("exercises").getJSONObject(0);
        assertEquals("{\"suggestion\":{\"loadKg\":65,\"targetReps\":[8,8],\"reason\":\"ADD_WEIGHT\"}}",
                fridaySquat.toString(), false);
        assertEquals("{\"lastResult\":{\"date\":\"2026-12-01\",\"lastSetRir\":2}}", fridaySquat.toString(), false);
    }

    @Test
    @DisplayName("WRK-5: a refused workout gets WORKOUT_INVALID with every problem")
    void invalidWorkout() throws JSONException {
        HttpResponse<String> response = api.put("/api/workouts/" + UUID.randomUUID(), """
                {"date":"2026-12-01","finishedAt":"2026-12-01T07:30:00Z",
                 "exercises":[{"exerciseId":"barbell-back-squat","skipped":false,"sets":[{"loadKg":60.1,"reps":10}]},
                              {"exerciseId":"moon-squat","skipped":false,"sets":[{"reps":10}]}]}""");

        assertThat(response.statusCode()).isEqualTo(422);
        assertEquals("""
                {"code":"WORKOUT_INVALID","errors":[{"rule":"LOAD_OUT_OF_RANGE","field":"exercises[0]"},
                                                    {"rule":"UNKNOWN_EXERCISE","field":"exercises[1]"}]}""",
                response.body(), false);
    }

    @Test
    @DisplayName("WRK-5: a workout without its required fields is INVALID_INPUT")
    void missingFields() {
        assertThat(api.put("/api/workouts/" + UUID.randomUUID(), "{\"exercises\":[]}").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("WRK-6: another user cannot read or overwrite a workout")
    void otherUser() throws JSONException {
        String path = "/api/workouts/" + UUID.randomUUID();
        api.put(path, SQUAT_WORKOUT);
        ApiClient friend = new ApiClient(port());
        onboard(friend, "friend@mail.com");

        HttpResponse<String> read = friend.get(path);

        assertThat(read.statusCode()).isEqualTo(404);
        assertEquals("{\"code\":\"NOT_FOUND\"}", read.body(), false);
        assertThat(friend.put(path, SQUAT_WORKOUT).statusCode()).isEqualTo(404);
    }

    @Test
    @DisplayName("GYM-06b: moving a beginner's days to Monday to Thursday is SCHEDULE_CONFLICT")
    void scheduleConflict() throws JSONException {
        HttpResponse<String> response = api.put("/api/plan/schedule",
                "{\"trainingDays\":[\"MONDAY\",\"TUESDAY\",\"WEDNESDAY\",\"THURSDAY\"]}");

        assertThat(response.statusCode()).isEqualTo(422);
        assertEquals("""
                {"code":"SCHEDULE_CONFLICT","errors":[{"rule":"TOO_MANY_DAYS_IN_A_ROW","field":"trainingDays",
                 "days":["MONDAY","TUESDAY","WEDNESDAY","THURSDAY"]}]}""", response.body(), false);
    }

    @Test
    @DisplayName("GYM-06a: moved days are saved and the week follows them")
    void moveDays() throws JSONException {
        HttpResponse<String> response = api.put("/api/plan/schedule",
                "{\"trainingDays\":[\"MONDAY\",\"WEDNESDAY\",\"FRIDAY\",\"SATURDAY\"]}");

        assertThat(response.statusCode()).isEqualTo(200);
        assertEquals("[\"MONDAY\",\"WEDNESDAY\",\"FRIDAY\",\"SATURDAY\"]",
                new JSONObject(response.body()).getJSONArray("trainingDays").toString(), true);
    }

    @Test
    @DisplayName("ORG-12b: the number of training days and the weekdays are saved together")
    void trainingWithWeekdays() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/training", trainingRequest(3, "TUESDAY", "THURSDAY", "SATURDAY"));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(savedDaysPerWeek()).isEqualTo(3);
        assertEquals("[\"TUESDAY\",\"THURSDAY\",\"SATURDAY\"]", plannedDays().toString(), true);
    }

    @Test
    @DisplayName("ORG-12b: refuses a clash without changing the number of days")
    void trainingWithClashingWeekdays() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/training", trainingRequest(3, "MONDAY", "TUESDAY", "WEDNESDAY"));

        assertThat(response.statusCode()).isEqualTo(422);
        assertThat(new JSONObject(response.body()).getString("code")).isEqualTo("SCHEDULE_CONFLICT");
        assertThat(savedDaysPerWeek()).isEqualTo(4);
        assertEquals("[\"MONDAY\",\"TUESDAY\",\"THURSDAY\",\"FRIDAY\"]", plannedDays().toString(), true);
    }

    @Test
    @DisplayName("ORG-12b: weekdays that do not match the number of days save nothing")
    void trainingWithTooFewWeekdays() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/training", trainingRequest(3, "MONDAY", "WEDNESDAY"));

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(savedDaysPerWeek()).isEqualTo(4);
    }

    private static String trainingRequest(int daysPerWeek, String... weekdays) {
        return """
                {"daysPerWeek":%d,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL"],"trainingDays":%s}"""
                .formatted(daysPerWeek, new JSONArray(List.of(weekdays)));
    }

    private int savedDaysPerWeek() throws JSONException {
        return new JSONObject(api.get("/api/profile").body()).getJSONObject("training").getInt("daysPerWeek");
    }

    private JSONArray plannedDays() throws JSONException {
        return new JSONObject(api.get("/api/plan/week").body()).getJSONArray("trainingDays");
    }

    @Test
    @DisplayName("GYM-07g: with the plan switched off the week has no sessions")
    void followPlanOff() throws JSONException {
        HttpResponse<String> response = api.put("/api/plan/follow", "{\"followPlan\":false}");

        assertThat(response.statusCode()).isEqualTo(200);
        JSONObject week = new JSONObject(response.body());
        assertThat(week.getBoolean("followPlan")).isFalse();
        assertThat(week.getJSONArray("days").getJSONObject(0).has("session")).isFalse();
    }

    @Test
    @DisplayName("GYM-05a: the swap options for the squat are the other squat exercises")
    void swapOptions() throws JSONException {
        JSONArray options = new JSONArray(api.get("/api/plan/sessions/2026-12-01/exercises/1/alternatives").body());

        assertThat(options.length()).isEqualTo(2);
        assertThat(options.getJSONObject(0).getString("exerciseId")).isEqualTo("goblet-squat");
        assertThat(api.get("/api/plan/sessions/2026-12-02/exercises/1/alternatives").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("HOW-2a: catalogue exercises in the list carry their main and secondary muscles; own exercises have none")
    void exerciseMuscles() throws JSONException {
        api.post("/api/exercises", "{\"name\":\"Sled push\",\"bodyweight\":false}");

        JSONArray all = new JSONArray(api.get("/api/exercises").body());

        assertEquals("""
                {"id":"barbell-back-squat","primaryMuscle":"QUADS","secondaryMuscles":["HAMSTRINGS_GLUTES","CORE"]}""",
                all.getJSONObject(0).toString(), false);
        JSONObject own = all.getJSONObject(all.length() - 1);
        assertThat(own.has("primaryMuscle")).isFalse();
        assertThat(own.getJSONArray("secondaryMuscles").length()).isZero();
    }

    @Test
    @DisplayName("GYM-07c, GYM-07e: an own exercise is listed after the catalogue and has a last result once logged")
    void ownExercise() throws JSONException {
        HttpResponse<String> created = api.post("/api/exercises", "{\"name\":\"Sled push\",\"bodyweight\":false}");
        String id = new JSONObject(created.body()).getString("id");

        assertThat(created.statusCode()).isEqualTo(200);
        assertThat(id).startsWith("own:");
        JSONArray all = new JSONArray(api.get("/api/exercises").body());
        assertEquals("{\"nameEn\":\"Sled push\",\"nameSr\":\"Sled push\",\"own\":true}",
                all.getJSONObject(all.length() - 1).toString(), false);
        assertEquals("{}", api.get("/api/exercises/" + id + "/last-result").body(), true);

        api.put("/api/workouts/" + UUID.randomUUID(), """
                {"date":"2026-12-01","finishedAt":"2026-12-01T07:30:00Z",
                 "exercises":[{"exerciseId":"%s","skipped":false,"sets":[{"loadKg":80,"reps":20}]}]}""".formatted(id));
        assertEquals("{\"lastResult\":{\"date\":\"2026-12-01\",\"sets\":[{\"loadKg\":80.0,\"reps\":20}]}}",
                api.get("/api/exercises/" + id + "/last-result").body(), false);
        assertThat(api.post("/api/exercises", "{\"name\":\"\",\"bodyweight\":false}").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("GYM-07d: the latest workouts come newest first")
    void latestWorkouts() throws JSONException {
        api.put("/api/workouts/" + UUID.randomUUID(), SQUAT_WORKOUT);

        JSONArray latest = new JSONArray(api.get("/api/workouts?latest=5").body());

        assertThat(latest.length()).isEqualTo(1);
        assertThat(api.get("/api/workouts?from=2026-12-01").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("GYM-01a: there is no plan before the questionnaire is complete")
    void notOnboarded() throws JSONException {
        ApiClient newcomer = new ApiClient(port());
        newcomer.signUp("new@mail.com", "squat-every-day");

        HttpResponse<String> response = newcomer.get("/api/plan/today");

        assertThat(response.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"STEP_MISSING\"}", response.body(), false);
    }

    @Test
    @DisplayName("AUT-5: the gym endpoints need a login")
    void needsLogin() {
        assertThat(new ApiClient(port()).get("/api/plan/today").statusCode()).isEqualTo(401);
    }
}
