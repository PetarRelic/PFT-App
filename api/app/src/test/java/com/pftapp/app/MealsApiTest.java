package com.pftapp.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/**
 * The meals endpoints (docs/specs/meals.md) on Tuesday 1 Dec 2026 for a man who dislikes fish but eats canned tuna,
 * with four meals a day.
 */
class MealsApiTest extends ApiTest {

    private static final String TODAY_PATH = "/api/meals/days/2026-12-01";
    private static final String FOOD = """
            {"dietType":"OMNIVORE","allergies":["LACTOSE"],"dislikedGroups":["FISH"],"mealsPerDay":4,"carbStyle":"LOW_CARB",
             "dislikedFoods":["beetroot"],"exceptions":["tuna-water"]}""";

    @BeforeEach
    void onboarded() {
        api.signUp("petar@mail.com", "squat-every-day");
        api.put("/api/profile/body", """
                {"sex":"MALE","birthDate":"1991-06-15","heightCm":180,"weightKg":95,"activityLevel":"MODERATE"}""");
        api.put("/api/profile/goal", "{\"goalWeightKg\":85,\"pace\":\"THREE_QUARTERS_PERCENT\"}");
        api.put("/api/profile/training", """
                {"daysPerWeek":4,"sessionMinutes":60,"experience":"BEGINNER","equipment":["BARBELL","BENCH","DUMBBELLS"]}""");
        api.put("/api/profile/food", FOOD);
        api.put("/api/profile/health", "{\"conditions\":[],\"acceptedDisclaimerVersion\":1}");
        api.post("/api/onboarding/completion", "");
    }

    private JSONObject day(String path) throws JSONException {
        HttpResponse<String> response = api.get(path);
        assertThat(response.statusCode()).isEqualTo(200);
        return new JSONObject(response.body());
    }

    private JSONObject add(String date, String json) throws JSONException {
        HttpResponse<String> response = api.post("/api/meals/days/" + date + "/entries", json);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(201);
        return new JSONObject(response.body());
    }

    private static List<String> ids(JSONArray meals) throws JSONException {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < meals.length(); i++) {
            ids.add(meals.getJSONObject(i).getString("id"));
        }
        return ids;
    }

    @Test
    @DisplayName("PRF-04e, PRF-04f: disliked foods and exceptions are saved with the food answers")
    void foodAnswers() throws JSONException {
        JSONObject food = new JSONObject(api.get("/api/profile").body()).getJSONObject("food");

        assertEquals("{\"dislikedFoods\":[\"beetroot\"],\"exceptions\":[\"tuna-water\"]}", food.toString(), false);
        HttpResponse<String> wrong = api.put("/api/profile/food", """
                {"dietType":"OMNIVORE","allergies":[],"dislikedGroups":[],"mealsPerDay":3,"carbStyle":"BALANCED",
                 "exceptions":["tuna-water"]}""");
        assertThat(wrong.statusCode()).isEqualTo(400);
        assertEquals("{\"code\":\"INVALID_INPUT\",\"errors\":[{\"field\":\"exceptions\"}]}", wrong.body(), false);
    }

    @Test
    @DisplayName("FOOD-6, MEAL-04a: foods are found by name or id, and a recipe is read with values per serving")
    void catalogue() throws JSONException {
        JSONArray found = new JSONArray(api.get("/api/foods?query=Tunj").body());
        assertThat(ids(found)).contains("tuna-water", "tuna-oil");
        assertEquals("""
                [{"id":"egg","nameEn":"Egg","category":"EGGS","allergens":["EGGS"],"unit":{"grams":50}},
                 {"id":"oats","category":"GRAINS"}]""", api.get("/api/foods?ids=egg,oats,nothing").body(), false);
        assertThat(new JSONArray(api.get("/api/foods?query=t").body()).length()).isZero();

        JSONObject recipe = new JSONObject(api.get("/api/recipes/tuna-bean-salad").body());
        assertThat(recipe.getInt("servings")).isEqualTo(1);
        assertThat(recipe.getJSONArray("ingredients").getJSONObject(0).toString())
                .contains("\"id\":\"tuna-water\"", "\"grams\":150");
        assertThat(recipe.getJSONObject("perServing").getDouble("kcal")).isPositive();
        assertThat(api.get("/api/recipes/nothing").statusCode()).isEqualTo(404);
    }

    @Test
    @DisplayName("UI-6, SUG-1, PRF-04j: an empty day has the target, four slots, no status and the filter line")
    void emptyDay() throws JSONException {
        JSONObject day = day(TODAY_PATH);

        assertEquals("""
                {"date":"2026-12-01","today":"2026-12-01","slots":["BREAKFAST","LUNCH","DINNER","SNACK"],
                 "eaten":{"kcal":0,"proteinG":0,"fatG":0,"carbsG":0},"entries":[],"filledFromTemplate":false,
                 "hasTemplate":false,
                 "filters":{"dietType":"OMNIVORE","allergies":["LACTOSE"],"dislikedGroups":["FISH"],
                   "dislikedFoods":[{"id":"beetroot"}],"exceptions":[{"id":"tuna-water","nameEn":"Canned tuna in water"}]}}""",
                day.toString(), false);
        assertThat(day.getJSONObject("target").getBoolean("lowCarb")).isTrue();
        assertThat(day.getJSONObject("planned").has("status")).isFalse();
        assertThat(day.getJSONObject("planned").getInt("kcalLeft")).isEqualTo(day.getJSONObject("target").getInt("kcal"));
    }

    @Test
    @DisplayName("E2E-9, PRF-04f: with fish disliked and canned tuna allowed, lunch shows the tuna salad and not hake")
    void tunaNotHake() throws JSONException {
        JSONObject suggestions = day(TODAY_PATH + "/suggestions?mealType=LUNCH");

        assertThat(ids(suggestions.getJSONArray("all"))).contains("tuna-bean-salad").doesNotContain("hake-chard-potatoes");
        assertThat(suggestions.getJSONArray("top").length()).isEqualTo(5);
        assertThat(suggestions.getBoolean("noMatch")).isFalse();
        assertThat(suggestions.getBoolean("dislikesRemovedSome")).as("SUG-6: the hint only comes with NO_MATCH").isFalse();
        assertThat(api.get(TODAY_PATH + "/suggestions?mealType=BRUNCH").statusCode()).isEqualTo(400);
    }

    @Test
    @DisplayName("DIN-1 to DIN-9: the dinner suggestion is worked out from what is left, and Add plans the dinner and its top-up")
    void dinnerSuggestion() throws JSONException {
        add("2026-12-01", """
                {"mealType":"BREAKFAST","kind":"RECIPE","refId":"protein-tortilla-eggs","amount":1,"eaten":true}""");

        JSONObject suggestion = day(TODAY_PATH + "/dinner-suggestion");

        assertEquals("{\"status\":\"SUGGESTIONS\",\"dinnerPlanned\":false,\"lowCarb\":true,\"light\":[]}",
                suggestion.toString(), false);
        assertThat(suggestion.getJSONObject("left").getDouble("kcal")).isPositive();
        JSONArray dinners = suggestion.getJSONArray("dinners");
        assertThat(dinners.length()).isBetween(1, 3);
        JSONObject first = dinners.getJSONObject(0);
        assertThat(first.getString("kind")).isEqualTo("RECIPE");
        assertThat(first.getDouble("servings")).isBetween(0.5, 1.5);
        for (int i = 0; i < dinners.length(); i++) {
            JSONArray topUps = dinners.getJSONObject(i).getJSONArray("topUps");
            for (int j = 0; j < topUps.length(); j++) {
                assertThat(topUps.getJSONObject(j).getString("foodId"))
                        .as("DIN-6b: lactose allergy leaves posni sir and yogurt out").isIn("turkey-ham", "tuna-water", "egg");
            }
        }

        add("2026-12-01", "{\"mealType\":\"DINNER\",\"kind\":\"RECIPE\",\"refId\":\"" + first.getString("id")
                + "\",\"amount\":" + first.getDouble("servings") + "}");
        JSONObject planned = day(TODAY_PATH + "/dinner-suggestion");

        assertThat(planned.getBoolean("dinnerPlanned")).isTrue();
        assertEquals(suggestion.getJSONArray("dinners"), planned.getJSONArray("dinners"), true);
        assertThat(api.get("/api/meals/days/2026-11-20/dinner-suggestion").statusCode()).isEqualTo(422);
    }

    @Test
    @DisplayName("MEAL-02b, MEAL-03, DAY-4: entries are added, eaten, scaled and removed, and the day adds them up")
    void entries() throws JSONException {
        JSONObject salad = add("2026-12-01", """
                {"mealType":"LUNCH","kind":"RECIPE","refId":"tuna-bean-salad","amount":1}""");
        JSONObject eggs = add("2026-12-01", """
                {"mealType":"BREAKFAST","kind":"FOOD","refId":"egg","amount":150,"eaten":true}""");
        assertEquals("{\"kind\":\"FOOD\",\"nameEn\":\"Egg\",\"amount\":150,\"eaten\":true,\"allergenWarning\":false}",
                eggs.toString(), false);
        double saladKcal = salad.getJSONObject("nutrients").getDouble("kcal");

        HttpResponse<String> changed = api.put("/api/meals/entries/" + salad.getString("id"), """
                {"mealType":"DINNER","amount":1.5,"eaten":true}""");
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(new JSONObject(changed.body()).getJSONObject("nutrients").getDouble("kcal"))
                .isCloseTo(saladKcal * 1.5, org.assertj.core.data.Offset.offset(0.2));

        JSONObject day = day(TODAY_PATH);
        assertThat(day.getJSONArray("entries").length()).isEqualTo(2);
        assertThat(day.getJSONObject("eaten").getInt("kcal")).isEqualTo(day.getJSONObject("planned").getInt("kcal"));
        assertThat(day.getJSONObject("planned").getString("status")).isEqualTo("ROOM_LEFT"); // POL-1: two of four slots filled

        assertThat(api.delete("/api/meals/entries/" + eggs.getString("id")).statusCode()).isEqualTo(204);
        assertThat(day(TODAY_PATH).getJSONArray("entries").length()).isEqualTo(1);
        assertThat(api.delete("/api/meals/entries/" + eggs.getString("id")).statusCode()).isEqualTo(404);
    }

    @Test
    @DisplayName("DAY-2, DAY-3, DAY-5: wrong portions, dates and items give MEAL_INVALID; an allergen is only a warning")
    void entryRules() throws JSONException {
        assertEquals("{\"code\":\"MEAL_INVALID\",\"errors\":[{\"rule\":\"PORTION_OUT_OF_RANGE\",\"field\":\"amount\"}]}",
                api.post(TODAY_PATH + "/entries", """
                        {"mealType":"LUNCH","kind":"RECIPE","refId":"tuna-bean-salad","amount":3}""").body(), false);
        assertEquals("{\"code\":\"MEAL_INVALID\",\"errors\":[{\"rule\":\"DATE_IN_FUTURE\",\"field\":\"eaten\"}]}",
                api.post("/api/meals/days/2026-12-02/entries", """
                        {"mealType":"LUNCH","kind":"RECIPE","refId":"tuna-bean-salad","amount":1,"eaten":true}""").body(),
                false);
        assertEquals("{\"code\":\"MEAL_INVALID\",\"errors\":[{\"rule\":\"DATE_OUT_OF_RANGE\",\"field\":\"date\"}]}",
                api.get("/api/meals/days/2026-11-23").body(), false);
        assertEquals("{\"code\":\"MEAL_INVALID\",\"errors\":[{\"rule\":\"UNKNOWN_ITEM\",\"field\":\"refId\"}]}",
                api.post(TODAY_PATH + "/entries", """
                        {"mealType":"LUNCH","kind":"FOOD","refId":"nothing","amount":100}""").body(), false);
        assertThat(api.post(TODAY_PATH + "/entries", "{\"mealType\":\"LUNCH\"}").statusCode()).isEqualTo(400);

        JSONObject cheese = add("2026-12-01", """
                {"mealType":"SNACK","kind":"FOOD","refId":"mladi-sir","amount":100}""");
        assertThat(cheese.getBoolean("allergenWarning")).isTrue();
    }

    @Test
    @DisplayName("MEAL-09a: my meals are made, changed, listed, logged and deleted; bad ones give INVALID_INPUT")
    void myMeals() throws JSONException {
        HttpResponse<String> made = api.post("/api/my-meals", """
                {"name":"Moja tortilja","mealTypes":["BREAKFAST"],
                 "ingredients":[{"foodId":"egg","grams":120},{"foodId":"oats","grams":40}]}""");
        assertThat(made.statusCode()).isEqualTo(201);
        JSONObject meal = new JSONObject(made.body());
        assertEquals("{\"name\":\"Moja tortilja\",\"mealTypes\":[\"BREAKFAST\"],\"allergens\":[\"EGGS\",\"GLUTEN\"]}",
                meal.toString(), false);
        String id = meal.getString("id");

        HttpResponse<String> changed = api.put("/api/my-meals/" + id, """
                {"name":"Jaja","mealTypes":["BREAKFAST","DINNER"],"ingredients":[{"foodId":"egg","grams":150}]}""");
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(ids(new JSONArray(api.get("/api/my-meals").body()))).containsExactly(id);
        add("2026-12-01", "{\"mealType\":\"DINNER\",\"kind\":\"MY_MEAL\",\"refId\":\"" + id + "\",\"amount\":1}");

        HttpResponse<String> bad = api.post("/api/my-meals", "{\"name\":\" \",\"mealTypes\":[],\"ingredients\":[]}");
        assertThat(bad.statusCode()).isEqualTo(400);
        assertEquals("""
                {"code":"INVALID_INPUT","errors":[{"field":"name"},{"field":"mealTypes"},{"field":"ingredients"}]}""",
                bad.body(), false);

        assertThat(api.delete("/api/my-meals/" + id).statusCode()).isEqualTo(204);
        assertThat(new JSONArray(api.get("/api/my-meals").body()).length()).isZero();
        assertThat(day(TODAY_PATH).getJSONArray("entries").length()).isEqualTo(1);
    }

    @Test
    @DisplayName("MEAL-10: a day saved as a template fills the same kind of day a week later, once")
    void templates() throws JSONException {
        add("2026-12-01", "{\"mealType\":\"LUNCH\",\"kind\":\"RECIPE\",\"refId\":\"tuna-bean-salad\",\"amount\":1}");
        String kind = day(TODAY_PATH).getString("dayKind");

        HttpResponse<String> saved = api.put("/api/meal-templates/" + kind, "{\"fromDate\":\"2026-12-01\"}");
        assertThat(saved.statusCode()).isEqualTo(200);
        assertEquals("{\"dayKind\":\"" + kind + "\",\"entries\":[{\"refId\":\"tuna-bean-salad\",\"mealType\":\"LUNCH\"}]}",
                saved.body(), false);
        assertThat(new JSONArray(api.get("/api/meal-templates").body()).length()).isEqualTo(1);

        JSONObject nextWeek = day("/api/meals/days/2026-12-08");
        assertThat(nextWeek.getBoolean("filledFromTemplate")).isTrue();
        assertThat(nextWeek.getJSONArray("entries").length()).isEqualTo(1);
        assertThat(api.put("/api/meal-templates/" + kind, "{\"fromDate\":\"2026-11-30\"}").statusCode()).isEqualTo(400);

        assertThat(api.delete("/api/meal-templates/" + kind).statusCode()).isEqualTo(204);
        assertThat(new JSONArray(api.get("/api/meal-templates").body()).length()).isZero();
        assertThat(day("/api/meals/days/2026-12-08").getJSONArray("entries").length()).isEqualTo(1);
    }

    @Test
    @DisplayName("E2E-11, DAY-8, PROG-03e: a slow week with food logged on 6 days gives TOO_SLOW and counts the days")
    void tooSlowWithFoodLogged() throws JSONException {
        for (int week = 0; week < 3; week++) {
            for (int day = 0; day < 7; day++) {
                LocalDate date = LocalDate.of(2026, 11, 9).plusWeeks(week).plusDays(day);
                api.put("/api/progress/days/" + date, "{\"weightKg\":" + (95.2 - week * 0.1) + "}");
            }
        }
        for (int day = 24; day <= 29; day++) {
            add("2026-11-" + day, "{\"mealType\":\"LUNCH\",\"kind\":\"FOOD\",\"refId\":\"oats\",\"amount\":550,\"eaten\":true}");
        }

        JSONObject checkIn = new JSONObject(api.get("/api/progress").body()).getJSONObject("checkIn");
        assertEquals("{\"result\":\"TOO_SLOW\",\"suggestion\":{\"kcalChange\":-100}}", checkIn.toString(), false);
        assertEquals("{\"foodLoggedDays\":6}", api.get("/api/progress/weeks/2026-11-23").body(), false);
    }
}
