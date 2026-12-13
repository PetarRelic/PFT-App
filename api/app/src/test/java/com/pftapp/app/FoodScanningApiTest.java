package com.pftapp.app;

import com.sun.net.httpserver.HttpServer;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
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

/** Food scanning (docs/specs/food-scanning.md) with Open Food Facts replaced by a stub that knows one product. */
class FoodScanningApiTest extends ApiTest {

    private static final String KNOWN = "8600043003055";
    private static final String UNKNOWN = "5901234123457";
    private static final List<String> OFF_REQUESTS = new CopyOnWriteArrayList<>();
    private static final HttpServer OFF = startOff();

    private static final String TORTILLA = """
            {"name":"Proteinska tortilja","per100g":{"kcal":250,"proteinG":32,"fatG":12,"carbsG":3.2,"saturatedFatG":7.5,
             "sugarsG":3.2,"saltG":1.1},"servingG":40,"barcode":"%s","group":"GRAINS","allergens":["GLUTEN"],"source":"SCAN"}""";

    private static HttpServer startOff() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", exchange -> {
                OFF_REQUESTS.add(exchange.getRequestURI().getPath());
                boolean known = exchange.getRequestURI().getPath().endsWith(KNOWN);
                byte[] body = (known
                        ? "{\"status\":1,\"product\":{\"product_name\":\"Ajvar\",\"brands\":\"Podravka\",\"nutriments\":{\"energy-kcal_100g\":90,\"fat_100g\":6}}}"
                        : "{\"status\":0}").getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(known ? 200 : 404, body.length);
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
    static void openFoodFacts(DynamicPropertyRegistry registry) {
        registry.add("pft.open-food-facts.base-url", () -> "http://127.0.0.1:" + OFF.getAddress().getPort());
    }

    @AfterAll
    static void stopOff() {
        OFF.stop(0);
    }

    @BeforeEach
    void onboarded() {
        jdbc.sql("TRUNCATE off_product_cache").update();
        OFF_REQUESTS.clear();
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

    private JSONObject addTortilla(String barcode) throws JSONException {
        HttpResponse<String> added = api.post("/api/my-foods", TORTILLA.formatted(barcode));
        assertThat(added.statusCode()).as(added.body()).isEqualTo(201);
        return new JSONObject(added.body());
    }

    @Test
    @DisplayName("UFD-1, UFD-7: a my food is saved, listed, changed and deleted")
    void myFoods() throws JSONException {
        JSONObject added = addTortilla(KNOWN);
        String id = added.getString("id");

        assertThat(added.getString("foodId")).isEqualTo("my:" + id);
        assertEquals("""
                [{"name":"Proteinska tortilja","per100g":{"kcal":250,"proteinG":32,"fatG":12,"carbsG":3.2,"saturatedFatG":7.5,
                  "sugarsG":3.2,"saltG":1.1},"servingG":40,"barcode":"8600043003055","group":"GRAINS","allergens":["GLUTEN"],
                  "source":"SCAN"}]""", api.get("/api/my-foods").body(), false);

        HttpResponse<String> changed = api.put("/api/my-foods/" + id, TORTILLA.formatted(KNOWN).replace("Proteinska tortilja", "Tortilja"));
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(new JSONObject(changed.body()).getString("name")).isEqualTo("Tortilja");

        assertThat(api.delete("/api/my-foods/" + id).statusCode()).isEqualTo(204);
        assertEquals("[]", api.get("/api/my-foods").body(), true);
    }

    @Test
    @DisplayName("UFD-2, UFD-2a, UFD-5: wrong numbers, numbers that don't add up and a taken barcode are refused")
    void refused() throws JSONException {
        HttpResponse<String> missing = api.post("/api/my-foods", """
                {"name":"X","per100g":{"kcal":100},"group":"OTHER","allergens":[],"source":"MANUAL"}""");
        assertThat(missing.statusCode()).isEqualTo(400);
        assertEquals("{\"code\":\"INVALID_INPUT\"}", missing.body(), false);

        String odd = TORTILLA.formatted(UNKNOWN).replace("\"kcal\":250", "\"kcal\":400");
        HttpResponse<String> mismatch = api.post("/api/my-foods", odd);
        assertThat(mismatch.statusCode()).isEqualTo(400);
        assertEquals("{\"code\":\"FOOD_ENERGY_MISMATCH\"}", mismatch.body(), false);
        assertThat(api.post("/api/my-foods", odd.replace("\"source\":\"SCAN\"", "\"source\":\"SCAN\",\"confirmedOdd\":true"))
                .statusCode()).isEqualTo(201);

        HttpResponse<String> taken = api.post("/api/my-foods", TORTILLA.formatted(UNKNOWN));
        assertThat(taken.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"BARCODE_TAKEN\"}", taken.body(), false);
    }

    @Test
    @DisplayName("UFD-3: my foods come first in search, tagged mine, and are logged in grams")
    void searchAndLog() throws JSONException {
        String foodId = addTortilla(KNOWN).getString("foodId");

        JSONArray found = new JSONArray(api.get("/api/foods?query=tortilj").body());
        assertEquals("{\"id\":\"" + foodId + "\",\"mine\":true,\"unit\":{\"nameEn\":\"serving\",\"grams\":40}}",
                found.getJSONObject(0).toString(), false);
        assertThat(found.getJSONObject(1).has("mine")).isFalse();

        HttpResponse<String> logged = api.post("/api/meals/days/2026-12-01/entries", """
                {"mealType":"BREAKFAST","kind":"FOOD","refId":"%s","amount":50,"eaten":true}""".formatted(foodId));
        assertThat(logged.statusCode()).as(logged.body()).isEqualTo(201);
        assertThat(new JSONObject(logged.body()).getJSONObject("nutrients").getDouble("kcal")).isEqualTo(125);
    }

    @Test
    @DisplayName("UFD-4a: a food used in a my meal is not deleted, and the meal is named")
    void inUse() throws JSONException {
        JSONObject food = addTortilla(KNOWN);
        api.post("/api/my-meals", """
                {"name":"Breakfast wrap","mealTypes":["BREAKFAST"],"ingredients":[{"foodId":"%s","grams":60}]}"""
                .formatted(food.getString("foodId")));

        HttpResponse<String> refused = api.delete("/api/my-foods/" + food.getString("id"));

        assertThat(refused.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"MY_FOOD_IN_USE\",\"detail\":\"Breakfast wrap\"}", refused.body(), false);
    }

    @Test
    @DisplayName("BAR-2, BAR-3, BAR-4: mine first, then Open Food Facts once, then not found")
    void barcodes() throws JSONException {
        assertEquals("""
                {"result":"OFF","code":"8600043003055","product":{"name":"Ajvar (Podravka)","per100g":{"kcal":90,"fatG":6},
                 "allergens":[]},"missing":["carbsG","proteinG"]}""", api.get("/api/barcodes/" + KNOWN).body(), true);
        api.get("/api/barcodes/" + KNOWN);
        assertThat(OFF_REQUESTS).hasSize(1);

        assertEquals("{\"result\":\"NOT_FOUND\",\"code\":\"5901234123457\"}", api.get("/api/barcodes/" + UNKNOWN).body(), true);

        addTortilla(KNOWN);
        assertEquals("{\"result\":\"MINE\",\"myFood\":{\"name\":\"Proteinska tortilja\"}}",
                api.get("/api/barcodes/" + KNOWN).body(), false);

        HttpResponse<String> bad = api.get("/api/barcodes/123");
        assertThat(bad.statusCode()).isEqualTo(400);
        assertEquals("{\"code\":\"INVALID_INPUT\",\"errors\":[{\"field\":\"code\"}]}", bad.body(), false);
    }

    @Test
    @DisplayName("SCN-3: the label text becomes values per 100 g; missing fields are left out")
    void labelParse() throws JSONException {
        HttpResponse<String> parsed = api.post("/api/foods/label-parse", new JSONObject()
                .put("text", "Energetska vrednost 1046 kJ / 250 kcal\nMasti 12 g\nProteini 32 g\nSo <0,5 g").toString());

        assertThat(parsed.statusCode()).isEqualTo(200);
        assertEquals("{\"per100g\":{\"kcal\":250,\"fatG\":12,\"proteinG\":32,\"saltG\":0}}", parsed.body(), true);
        assertThat(api.post("/api/foods/label-parse", "{}").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("PRIV-01k: my foods are in the data export")
    void export() throws JSONException {
        addTortilla(KNOWN);

        JSONObject export = new JSONObject(api.get("/api/me/export").body());

        assertEquals("[{\"name\":\"Proteinska tortilja\",\"barcode\":\"8600043003055\"}]",
                export.getJSONArray("myFoods").toString(), false);
    }
}
