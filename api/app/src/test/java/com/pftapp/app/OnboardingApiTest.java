package com.pftapp.app;

import org.json.JSONException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

class OnboardingApiTest extends ApiTest {

    private static final String CAL_A_BODY = """
            {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""";
    private static final String CAL_A_GOAL = """
            {"goalWeightKg":85,"pace":"THREE_QUARTERS_PERCENT"}""";
    private static final String TRAINING = """
            {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""";
    private static final String FOOD = """
            {"dietType":"OMNIVORE","allergies":["LACTOSE"],"dislikedGroups":["FISH"],"mealsPerDay":4,"carbStyle":"BALANCED"}""";
    private static final String HEALTH = """
            {"conditions":[],"acceptedDisclaimerVersion":1}""";

    @BeforeEach
    void signUp() {
        api.signUp("petar@mail.com", "squat-every-day");
    }

    @Test
    @DisplayName("PRF-00a: a new account starts at the body step")
    void newAccount() throws JSONException {
        HttpResponse<String> response = api.get("/api/me");

        assertThat(response.statusCode()).isEqualTo(200);
        assertEquals("""
                {"email":"petar@mail.com","onboarding":{"nextStep":"BODY","complete":false},"currentDisclaimerVersion":1,"entitlements":[]}
                """, response.body(), true);
    }

    @Test
    @DisplayName("E2E-1 (API): the CAL-A user answers all steps, creates the plan and sees CAL-A and MAC-A")
    void wholeQuestionnaire() throws JSONException {
        assertThat(api.put("/api/profile/body", CAL_A_BODY).statusCode()).isEqualTo(200);
        assertThat(api.put("/api/profile/goal", CAL_A_GOAL).statusCode()).isEqualTo(200);
        assertThat(api.put("/api/profile/training", TRAINING).statusCode()).isEqualTo(200);
        assertThat(api.put("/api/profile/food", FOOD).statusCode()).isEqualTo(200);
        HttpResponse<String> health = api.put("/api/profile/health", HEALTH);

        HttpResponse<String> completion = api.post("/api/onboarding/completion", "");

        assertEquals("{\"onboarding\":{\"nextStep\":\"SUMMARY\",\"complete\":false}}", health.body(), false);
        assertThat(completion.statusCode()).isEqualTo(200);
        assertEquals("""
                {"targetKcal":2210,"expectedWeeklyLossKg":0.67,"goalDate":"2027-03-16",
                 "trainingDay":{"kcal":2210,"proteinG":162,"fatG":61,"carbsG":252},
                 "restDay":{"kcal":2210,"proteinG":162,"fatG":61,"carbsG":252},
                 "perMeal":{"kcal":552.5,"proteinG":40.5},"fiberG":31,"waterMl":3325,"flags":["PACE_CAPPED"]}
                """, completion.body(), true);
        assertEquals("{\"onboarding\":{\"complete\":true},\"acceptedDisclaimerVersion\":1}", api.get("/api/me").body(), false);
    }

    @Test
    @DisplayName("PRF-00c: saved answers come back in the same shape")
    void answersComeBack() throws JSONException {
        api.put("/api/profile/body", CAL_A_BODY);
        api.put("/api/profile/goal", CAL_A_GOAL);

        HttpResponse<String> response = api.get("/api/profile");

        assertEquals("{\"onboarding\":{\"nextStep\":\"TRAINING\",\"complete\":false},\"body\":" + CAL_A_BODY
                + ",\"goal\":" + CAL_A_GOAL + "}", response.body(), true);
    }

    @Test
    @DisplayName("PRF-01b, ONB-2: out-of-range fields answer 422 with each field's allowed range")
    void ruleViolation() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1940-01-01","heightCm":99,"weightKg":95,"activityLevel":"MODERATE"}""");

        assertThat(response.statusCode()).isEqualTo(422);
        assertEquals("""
                {"code":"RULE_VIOLATION","errors":[
                  {"rule":"OUT_OF_RANGE","field":"birthDate","min":18,"max":80},
                  {"rule":"OUT_OF_RANGE","field":"heightCm","min":100,"max":250}]}
                """, response.body(), false);
    }

    @Test
    @DisplayName("PRF-02b: a goal under BMI 18.5 answers 422 with the lowest goal allowed")
    void goalTooLow() throws JSONException {
        api.put("/api/profile/body", CAL_A_BODY);

        HttpResponse<String> response = api.put("/api/profile/goal", "{\"goalWeightKg\":55,\"pace\":\"HALF_PERCENT\"}");

        assertEquals("{\"errors\":[{\"rule\":\"GOAL_TOO_LOW\",\"field\":\"goalWeightKg\",\"min\":60.0}]}", response.body(), false);
    }

    @Test
    @DisplayName("PRF-02a: the preview shows the target and goal date")
    void preview() throws JSONException {
        api.put("/api/profile/body", CAL_A_BODY);

        HttpResponse<String> response = api.post("/api/targets/preview", CAL_A_GOAL);

        assertEquals("{\"targetKcal\":2210,\"goalDate\":\"2027-03-16\"}", response.body(), false);
    }

    @Test
    @DisplayName("PRF-00b: a step before its earlier steps answers 409 STEP_MISSING")
    void stepMissing() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/training", TRAINING);

        assertThat(response.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"STEP_MISSING\"}", response.body(), false);
    }

    @Test
    @DisplayName("ONB-2: missing fields answer 400 INVALID_INPUT naming each one")
    void missingFields() throws JSONException {
        HttpResponse<String> response = api.put("/api/profile/body", "{\"sex\":\"MALE\"}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertEquals("""
                {"code":"INVALID_INPUT","errors":[
                  {"rule":"REQUIRED","field":"birthDate"},{"rule":"REQUIRED","field":"heightCm"},
                  {"rule":"REQUIRED","field":"weightKg"},{"rule":"REQUIRED","field":"activityLevel"}]}
                """, response.body(), false);
    }

    @Test
    @DisplayName("ONB-2: an unknown value answers 400 INVALID_INPUT")
    void unknownValue() {
        HttpResponse<String> response = api.put("/api/profile/body", CAL_A_BODY.replace("MALE", "ROBOT"));

        assertThat(response.statusCode()).isEqualTo(400);
    }
}
