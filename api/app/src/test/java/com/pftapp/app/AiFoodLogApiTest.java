package com.pftapp.app;

import com.sun.net.httpserver.HttpServer;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/** AI food logging (docs/specs/ai-food-logging.md) with Claude replaced by a stub that always finds eggs and bread. */
@ExtendWith(OutputCaptureExtension.class)
class AiFoodLogApiTest extends ApiTest {

    private static final String TEXT = "2 jaja i parce hleba za dorucak";
    private static final String EGGS = """
            {"name":"jaja","per100g":{"kcal":143,"proteinG":12.6,"fatG":9.5,"carbsG":0.7,"fiberG":0},"group":"EGGS","allergens":["EGGS"]}""";
    private static final String BREAD = """
            {"name":"beli hleb","per100g":{"kcal":265,"proteinG":9,"fatG":3.2,"carbsG":49,"fiberG":2.7},"group":"GRAINS","allergens":["GLUTEN"]}""";
    private static final String CLAUDE_ROWS = """
            {"foods":[{"name":"jaja","grams":100,"amount_source":"ESTIMATED","kcal":143,"protein_g":12.6,"fat_g":9.5,"carbs_g":0.7,
             "fiber_g":0,"group":"EGGS","allergens":["EGGS"]},
             {"name":"beli hleb","grams":30,"amount_source":"ESTIMATED","kcal":265,"protein_g":9,"fat_g":3.2,"carbs_g":49,
             "fiber_g":2.7,"group":"GRAINS","allergens":["GLUTEN"]}]}""";

    private static final List<String> CLAUDE_REQUESTS = new CopyOnWriteArrayList<>();
    private static volatile int claudeStatus = 200;
    private static final HttpServer CLAUDE = startClaude();

    private static HttpServer startClaude() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", exchange -> {
                CLAUDE_REQUESTS.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                byte[] body = ("{\"id\":\"msg_1\",\"type\":\"message\",\"role\":\"assistant\",\"model\":\"claude-haiku-5-5\","
                        + "\"stop_reason\":\"end_turn\",\"stop_sequence\":null,\"content\":[{\"type\":\"text\",\"text\":"
                        + JSONObject.quote(CLAUDE_ROWS) + "}],\"usage\":{\"input_tokens\":1500,\"output_tokens\":400}}")
                        .getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(claudeStatus, body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
            return server;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void claude(DynamicPropertyRegistry registry) {
        registry.add("pft.ai-food-log.base-url", () -> "http://127.0.0.1:" + CLAUDE.getAddress().getPort());
        registry.add("pft.ai-food-log.api-key", () -> "test-key");
    }

    @AfterAll
    static void stopClaude() {
        CLAUDE.stop(0);
    }

    @BeforeEach
    void onboarded() {
        CLAUDE_REQUESTS.clear();
        claudeStatus = 200;
        api.signUp("petar@mail.com", "squat-every-day");
        api.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""");
        api.put("/api/profile/goal", "{\"goalWeightKg\":85,\"pace\":\"THREE_QUARTERS_PERCENT\"}");
        api.put("/api/profile/training", """
                {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""");
        api.put("/api/profile/food", """
                {"dietType":"OMNIVORE","allergies":["EGGS"],"dislikedGroups":[],"mealsPerDay":4,"carbStyle":"BALANCED"}""");
        api.put("/api/profile/health", "{\"conditions\":[],\"acceptedDisclaimerVersion\":1}");
        api.post("/api/onboarding/completion", "");
    }

    /** The one-off statement of ENT-3, as in the README. */
    private void switchOn() {
        jdbc.sql("""
                INSERT INTO user_entitlement (user_id, entitlement)
                SELECT id, 'AI_FOOD_LOG' FROM user_account WHERE email = 'petar@mail.com'
                ON CONFLICT DO NOTHING""").update();
    }

    private HttpResponse<String> draft() {
        return api.post("/api/food-log/ai-draft", """
                {"text":"%s","mealType":"LUNCH","date":"2026-12-01","language":"SR"}""".formatted(TEXT));
    }

    private HttpResponse<String> confirm(String rows) {
        return api.post("/api/food-log/ai-draft/confirmation", """
                {"text":"%s","mealType":"BREAKFAST","date":"2026-12-01","language":"SR","rows":[%s]}""".formatted(TEXT, rows));
    }

    private static String estimate(String food, int grams) {
        return "{\"estimate\":" + food + ",\"grams\":" + grams + ",\"amountSource\":\"ESTIMATED\"}";
    }

    private static void assertProblem(HttpResponse<String> response, int status, String code) throws JSONException {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        assertThat(new JSONObject(response.body()).getString("code")).isEqualTo(code);
    }

    private int count(String table) {
        return jdbc.sql("SELECT count(*) FROM " + table).query(Integer.class).single();
    }

    @Test
    @DisplayName("ENT-1, ENT-2, AIL-7: without the entitlement the account shows none, a draft is 403 and the AI is not asked")
    void notPaid() throws JSONException {
        assertEquals("{\"entitlements\":[]}", api.get("/api/me").body(), false);

        assertProblem(draft(), 403, "PAID_FEATURE");
        assertThat(CLAUDE_REQUESTS).isEmpty();
    }

    @Test
    @DisplayName("AIL-a, AIL-1, AIL-2: the draft has both foods with nutrition worked out by the API, and nothing is saved")
    void draftOnly() throws JSONException {
        switchOn();
        assertEquals("{\"entitlements\":[\"AI_FOOD_LOG\"]}", api.get("/api/me").body(), false);

        HttpResponse<String> draft = draft();

        assertThat(draft.statusCode()).as(draft.body()).isEqualTo(200);
        assertEquals("""
                {"mealType":"BREAKFAST","date":"2026-12-01","couldNotWorkOut":[],
                 "total":{"kcal":222.5,"proteinG":15.3,"fatG":10.5,"carbsG":15.4,"fiberG":0.8},
                 "rows":[{"estimate":%s,"grams":100,"amountSource":"ESTIMATED",
                          "nutrients":{"kcal":143,"proteinG":12.6,"fatG":9.5,"carbsG":0.7,"fiberG":0}},
                         {"estimate":%s,"grams":30,"amountSource":"ESTIMATED",
                          "nutrients":{"kcal":79.5,"proteinG":2.7,"fatG":1,"carbsG":14.7,"fiberG":0.8}}]}"""
                .formatted(EGGS, BREAD), draft.body(), true);
        assertThat(count("user_food") + count("food_entry") + count("ai_draft_cache")).isZero();
    }

    @Test
    @DisplayName("AIL-4, AIL-11, CCH-2, CCH-3: confirm logs the rows and saves my foods; the same text then needs no AI")
    void confirmThenCache() throws JSONException {
        switchOn();
        draft();

        HttpResponse<String> confirmed = confirm(estimate(EGGS, 120) + "," + estimate(BREAD, 30));

        assertThat(confirmed.statusCode()).as(confirmed.body()).isEqualTo(201);
        assertEquals("[{\"nameSr\":\"jaja\",\"amount\":120,\"eaten\":true,\"allergenWarning\":true},{\"nameSr\":\"beli hleb\",\"allergenWarning\":false}]",
                confirmed.body(), false);
        assertEquals("[{\"name\":\"beli hleb\",\"source\":\"AI_ESTIMATE\"},{\"name\":\"jaja\",\"source\":\"AI_ESTIMATE\"}]",
                api.get("/api/my-foods").body(), false);
        assertEquals("{\"source\":\"mine:ai_estimate\",\"mine\":true}",
                new JSONArray(api.get("/api/foods?query=jaja").body()).getJSONObject(0).toString(), false);

        assertEquals("""
                {"mealType":"BREAKFAST","rows":[{"food":{"nameSr":"jaja","mine":true},"grams":120.0},{"food":{"nameSr":"beli hleb"},"grams":30.0}]}""",
                draft().body(), false);
        assertThat(CLAUDE_REQUESTS).hasSize(1);
    }

    @Test
    @DisplayName("AIL-4: when one row is refused, nothing of the draft is saved")
    void allOrNothing() throws JSONException {
        assertProblem(confirm(estimate(EGGS, 100) + ",{\"foodId\":\"my:unknown\",\"grams\":30,\"amountSource\":\"STATED\"}"),
                422, "MEAL_INVALID");

        assertThat(count("user_food") + count("food_entry") + count("ai_draft_cache")).isZero();
    }

    @Test
    @DisplayName("AIL-1, AIL-4: missing fields and rows with both or neither food are refused")
    void invalid() throws JSONException {
        switchOn();
        assertProblem(api.post("/api/food-log/ai-draft", "{\"text\":\"jaja\"}"), 400, "INVALID_INPUT");
        assertProblem(confirm("{\"grams\":30,\"amountSource\":\"STATED\"}"), 400, "INVALID_INPUT");
        assertProblem(confirm(""), 400, "INVALID_INPUT");
        assertProblem(confirm(estimate(EGGS.replace("143", "400"), 100)), 400, "FOOD_ENERGY_MISMATCH");
    }

    @Test
    @DisplayName("AIL-8: a failing AI is 503, and the 31st request of the day is 429")
    void failureAndLimit() throws JSONException {
        switchOn();
        claudeStatus = 529;
        assertProblem(draft(), 503, "AI_UNAVAILABLE");

        jdbc.sql("UPDATE ai_daily_usage SET requests = 30").update();
        claudeStatus = 200;
        assertProblem(draft(), 429, "AI_LIMIT_REACHED");
        assertThat(CLAUDE_REQUESTS).hasSize(1);
    }

    @Test
    @DisplayName("Guardrails, Q6: only the text goes to the AI, and the log has no text and no user")
    void privacy(CapturedOutput output) {
        switchOn();
        String userId = jdbc.sql("SELECT id::text FROM user_account").query(String.class).single();

        draft();

        assertThat(CLAUDE_REQUESTS.getFirst()).contains(TEXT).doesNotContain("petar").doesNotContain(userId);
        assertThat(output.getAll()).contains("AI food log request").contains("cache=miss calls=1 inputTokens=1500 outputTokens=400")
                .doesNotContain(TEXT).doesNotContain(userId).doesNotContain("test-key");
    }

    @Test
    @DisplayName("ENT-1, NFR-05: the export has my entitlements, and deleting the account removes the AI data")
    void exportAndDelete() throws JSONException {
        switchOn();
        draft();
        confirm(estimate(EGGS, 100));

        JSONObject export = new JSONObject(api.get("/api/me/export").body());
        assertThat(export.getJSONArray("entitlements").getJSONObject(0).getString("entitlement")).isEqualTo("AI_FOOD_LOG");
        assertThat(export.getJSONArray("myFoods").length()).isEqualTo(1);

        jdbc.sql("DELETE FROM user_account").update();
        assertThat(count("user_entitlement") + count("ai_draft_cache") + count("ai_daily_usage")).isZero();
    }
}
