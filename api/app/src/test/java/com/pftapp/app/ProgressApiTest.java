package com.pftapp.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/**
 * The progress endpoints (docs/specs/progress.md) on Tuesday 1 Dec 2026 for a man who started at 95 kg that day.
 * The last finished week is 23 to 29 Nov.
 */
class ProgressApiTest extends ApiTest {

    private static final LocalDate WEEK = LocalDate.of(2026, 11, 23);

    @BeforeEach
    void onboarded() {
        api.signUp("petar@mail.com", "squat-every-day");
        api.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""");
        api.put("/api/profile/goal", "{\"goalWeightKg\":85,\"pace\":\"THREE_QUARTERS_PERCENT\"}");
        api.put("/api/profile/training", """
                {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""");
        api.put("/api/profile/food", """
                {"dietType":"OMNIVORE","allergies":[],"dislikedGroups":[],"mealsPerDay":4,"carbStyle":"BALANCED"}""");
        api.put("/api/profile/health", "{\"conditions\":[],\"acceptedDisclaimerVersion\":1}");
        api.post("/api/onboarding/completion", "");
    }

    /** Seven weigh-ins a week for the three weeks before this week, at these weekly weights. */
    private void threeWeeks(double twoWeeksAgo, double lastWeek, double thisWeek) {
        double[] weights = {twoWeeksAgo, lastWeek, thisWeek};
        for (int week = 0; week < 3; week++) {
            for (int day = 0; day < 7; day++) {
                LocalDate date = WEEK.minusWeeks(2 - week).plusDays(day);
                api.put("/api/progress/days/" + date, "{\"weightKg\":" + weights[week] + "}");
            }
        }
    }

    private JSONObject progress() throws JSONException {
        return new JSONObject(api.get("/api/progress").body());
    }

    @Test
    @DisplayName("PROG-01a, LOG-1: a day is saved with weight, waist and steps, and read back on the chart")
    void saveDay() throws JSONException {
        HttpResponse<String> saved = api.put("/api/progress/days/2026-12-01", """
                {"weightKg":94.46,"waistCm":101,"steps":8123}""");

        assertThat(saved.statusCode()).isEqualTo(200);
        assertEquals("{\"date\":\"2026-12-01\",\"weightKg\":94.5,\"waistCm\":101.0,\"steps\":8123}", saved.body(), true);
        JSONArray days = progress().getJSONArray("days");
        assertThat(days.length()).isEqualTo(1);
        assertEquals("{\"date\":\"2026-12-01\",\"weightKg\":94.5,\"waistCm\":101.0,\"steps\":8123,\"averageKg\":94.5}",
                days.getJSONObject(0).toString(), true);
    }

    @Test
    @DisplayName("PROG-01b, PROG-01d: values and dates outside the rules give LOG_INVALID with every problem")
    void invalidDay() throws JSONException {
        HttpResponse<String> response = api.put("/api/progress/days/2026-10-31", "{\"weightKg\":20,\"steps\":100001}");

        assertThat(response.statusCode()).isEqualTo(422);
        assertEquals("""
                {"code":"LOG_INVALID","errors":[
                  {"rule":"DATE_OUT_OF_RANGE","field":"date"},
                  {"rule":"OUT_OF_RANGE","field":"weightKg","min":35,"max":300},
                  {"rule":"OUT_OF_RANGE","field":"steps","min":0,"max":100000}]}""", response.body(), false);
        assertEquals("{\"code\":\"LOG_INVALID\",\"errors\":[{\"rule\":\"NOTHING_TO_SAVE\"}]}",
                api.put("/api/progress/days/2026-12-01", "{}").body(), false);
    }

    @Test
    @DisplayName("PROG-01c: a day is deleted")
    void deleteDay() throws JSONException {
        HttpResponse<String> deleted = api.delete("/api/progress/days/2026-12-01");

        assertThat(deleted.statusCode()).isEqualTo(204);
        assertThat(progress().getJSONArray("days").length()).isZero();
    }

    @Test
    @DisplayName("PROG-02, LOG-3: the overview starts with the onboarding weight, the goal, the targets and the waist card")
    void overview() throws JSONException {
        assertEquals("""
                {"today":"2026-12-01","range":"FOUR_WEEKS","goalWeightKg":85,
                 "days":[{"date":"2026-12-01","weightKg":95.0,"averageKg":95.0}],
                 "latestWeightKg":95.0,"currentAverageKg":95.0,"sinceStartKg":0.0,"waistDue":true,
                 "stepTarget":8000,"targetKcal":2210,"firstWeek":"2026-11-30"}""", progress().toString(), true);
        assertThat(api.get("/api/progress?range=SOMETIME").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("E2E-6, decision 2: a flat scale without food logging gives LOG_FOOD_FIRST")
    void logFoodFirst() throws JSONException {
        threeWeeks(95.2, 95.1, 95.0);

        JSONObject checkIn = progress().getJSONObject("checkIn");

        assertEquals("""
                {"weekStart":"2026-11-23","result":"LOG_FOOD_FIRST","ratesPercent":[0.11,0.11],"waiting":false}""",
                checkIn.toString(), true);
    }

    @Test
    @DisplayName("E2E-7, PROG-04b: a too-fast loss suggests +100 kcal; accepting it raises the target")
    void acceptSuggestion() throws JSONException {
        threeWeeks(97.0, 95.9, 94.8);
        JSONObject checkIn = progress().getJSONObject("checkIn");
        assertEquals("""
                {"result":"TOO_FAST","suggestion":{"kcalChange":100,"stepChange":0,"targetKcal":2310,"stepTarget":8000}}""",
                checkIn.toString(), false);

        HttpResponse<String> answered = api.put("/api/progress/check-in", "{\"weekStart\":\"2026-11-23\",\"accept\":true}");

        assertThat(answered.statusCode()).isEqualTo(200);
        assertEquals("{\"answer\":\"ACCEPTED\"}", answered.body(), false);
        assertThat(new JSONObject(api.get("/api/targets").body()).getInt("targetKcal")).isEqualTo(2310);
        assertThat(progress().getInt("targetKcal")).isEqualTo(2310);
    }

    @Test
    @DisplayName("PROG-04d: a second answer gives 409 SUGGESTION_CLOSED; a missing field gives 400")
    void answerOnce() throws JSONException {
        threeWeeks(97.0, 95.9, 94.8);
        api.put("/api/progress/check-in", "{\"weekStart\":\"2026-11-23\",\"accept\":false}");

        HttpResponse<String> again = api.put("/api/progress/check-in", "{\"weekStart\":\"2026-11-23\",\"accept\":true}");

        assertThat(again.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"SUGGESTION_CLOSED\"}", again.body(), false);
        assertThat(api.put("/api/progress/check-in", "{\"weekStart\":\"2026-11-23\"}").statusCode()).isEqualTo(400);
        assertThat(new JSONObject(api.get("/api/targets").body()).getInt("targetKcal")).isEqualTo(2210);
    }

    @Test
    @DisplayName("CHK-7: a week average 2 kg under the profile weight moves the profile weight and the targets")
    void newWeight() throws JSONException {
        threeWeeks(93.5, 93.2, 92.9);

        JSONObject checkIn = progress().getJSONObject("checkIn");

        JSONObject profile = new JSONObject(api.get("/api/profile").body());
        assertThat(profile.getJSONObject("body").getDouble("weightKg")).isEqualTo(92.9);
        int target = new JSONObject(api.get("/api/targets").body()).getInt("targetKcal");
        assertEquals("{\"newWeight\":{\"weightKg\":92.9,\"targetKcal\":" + target + "}}", checkIn.toString(), false);
    }

    @Test
    @DisplayName("PROG-03: the week summary has weight, sessions, top sets and steps")
    void weekSummary() throws JSONException {
        threeWeeks(95.2, 95.1, 94.8);
        api.put("/api/progress/days/2026-11-24", "{\"weightKg\":94.8,\"steps\":9000}");
        api.put("/api/workouts/" + UUID.randomUUID(), """
                {"date":"2026-11-25","finishedAt":"2026-11-25T18:00:00Z",
                 "exercises":[{"exerciseId":"barbell-back-squat","skipped":false,"sets":[{"loadKg":60,"reps":10}]}]}""");

        HttpResponse<String> response = api.get("/api/progress/weeks/2026-11-23");

        assertThat(response.statusCode()).isEqualTo(200);
        assertEquals("""
                {"weekStart":"2026-11-23","averageKg":94.8,"weighIns":7,"weightChangeKg":-0.3,"followPlan":true,
                 "ownWorkouts":1,"stepsAverage":9000,"stepDays":1,
                 "topSets":[{"exerciseId":"barbell-back-squat","nameEn":"Barbell back squat","bodyweight":false,
                             "loadKg":60.0,"reps":10,"trend":"NEW"}]}""", response.body(), false);
        assertThat(new JSONObject(response.body()).has("daysWithinTarget")).isFalse();
        assertThat(api.get("/api/progress/weeks/2026-11-24").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("LOG-5, NFR-04: another user does not see these entries")
    void ownEntriesOnly() throws JSONException {
        api.put("/api/progress/days/2026-11-30", "{\"weightKg\":95.5}");
        ApiClient other = new ApiClient(port());
        other.signUp("ana@mail.com", "squat-every-day");

        assertThat(other.get("/api/progress").statusCode()).isEqualTo(409);
        assertThat(progress().getJSONArray("days").length()).isEqualTo(2);
    }

    @Test
    @DisplayName("SLP-01a, SLP-01b, SLP-01c: sleep is saved with the day, read back on the chart, and removed when left out")
    void saveSleep() throws JSONException {
        HttpResponse<String> saved = api.put("/api/progress/days/2026-12-01", "{\"sleepHours\":7.4,\"sleepQuality\":4}");

        assertThat(saved.statusCode()).isEqualTo(200);
        assertEquals("{\"date\":\"2026-12-01\",\"sleepHours\":7.5,\"sleepQuality\":4}", saved.body(), true);
        assertEquals("{\"date\":\"2026-12-01\",\"sleepHours\":7.5,\"sleepQuality\":4}",
                progress().getJSONArray("days").getJSONObject(0).toString(), true);
        assertEquals("{\"date\":\"2026-12-01\",\"sleepQuality\":3}",
                api.put("/api/progress/days/2026-12-01", "{\"sleepQuality\":3}").body(), true);
    }

    @Test
    @DisplayName("SLP-01d: sleep outside the ranges gives LOG_INVALID with the field and its range")
    void invalidSleep() throws JSONException {
        HttpResponse<String> response = api.put("/api/progress/days/2026-12-01", "{\"sleepHours\":17,\"sleepQuality\":0}");

        assertThat(response.statusCode()).isEqualTo(422);
        assertEquals("""
                {"code":"LOG_INVALID","errors":[
                  {"rule":"OUT_OF_RANGE","field":"sleepHours","min":0,"max":16},
                  {"rule":"OUT_OF_RANGE","field":"sleepQuality","min":1,"max":5}]}""", response.body(), false);
    }

    @Test
    @DisplayName("LOG-6: PATCH changes the values sent and keeps the day's others")
    void changeDay() throws JSONException {
        api.put("/api/progress/days/2026-12-01", "{\"weightKg\":95,\"waistCm\":101,\"steps\":8123,\"sleepHours\":7}");

        HttpResponse<String> changed = api.patch("/api/progress/days/2026-12-01", "{\"weightKg\":94.5}");

        assertThat(changed.statusCode()).isEqualTo(200);
        assertEquals("{\"date\":\"2026-12-01\",\"weightKg\":94.5,\"waistCm\":101.0,\"steps\":8123,\"sleepHours\":7.0}",
                changed.body(), true);
        assertThat(api.patch("/api/progress/days/2026-12-01", "{}").statusCode()).isEqualTo(422);
    }

    @Test
    @DisplayName("SLP-02c: the week summary has the sleep averages and nights, and no averages without sleep")
    void weekSleep() throws JSONException {
        api.put("/api/progress/days/2026-11-23", "{\"sleepHours\":7.5,\"sleepQuality\":4}");
        api.put("/api/progress/days/2026-11-24", "{\"sleepHours\":6.5}");
        api.put("/api/progress/days/2026-11-16", "{\"steps\":8000}");

        JSONObject week = new JSONObject(api.get("/api/progress/weeks/2026-11-23").body());
        JSONObject weekBefore = new JSONObject(api.get("/api/progress/weeks/2026-11-16").body());

        assertEquals("{\"sleepHoursAverage\":7.0,\"sleepQualityAverage\":4.0,\"sleepNights\":2}", week.toString(), false);
        assertThat(weekBefore.getInt("sleepNights")).isZero();
        assertThat(weekBefore.has("sleepHoursAverage")).isFalse();
        assertThat(weekBefore.has("sleepQualityAverage")).isFalse();
    }
}
