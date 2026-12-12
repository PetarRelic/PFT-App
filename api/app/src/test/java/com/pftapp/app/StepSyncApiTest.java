package com.pftapp.app;

import org.json.JSONException;
import org.json.JSONObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

/** Step sync (docs/specs/step-sync.md) on Tuesday 1 Dec 2026, 09:00 in Belgrade. */
class StepSyncApiTest extends ApiTest {

    private static final String SYNC = "/api/sync/steps";
    private static final String KEY = "/api/me/step-sync-key";

    @BeforeEach
    void signedUp() {
        api.signUp("petar@mail.com", "squat-every-day");
    }

    private String newKey() throws JSONException {
        HttpResponse<String> created = api.post(KEY, "");
        assertThat(created.statusCode()).isEqualTo(201);
        return new JSONObject(created.body()).getString("key");
    }

    private HttpResponse<String> sync(String key, String json) {
        return api.postFromPhone(SYNC, key, json, null);
    }

    private static String code(HttpResponse<String> response) throws JSONException {
        return new JSONObject(response.body()).getString("code");
    }

    @Test
    @DisplayName("SYNC-01, UI-11: without a key the status says so; a new key is shown once with its date")
    void createKey() throws JSONException {
        assertEquals("{\"exists\":false}", api.get(KEY).body(), true);

        HttpResponse<String> created = api.post(KEY, "");

        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(created.headers().firstValue("Cache-Control")).hasValueSatisfying(value -> assertThat(value).contains("no-store"));
        JSONObject body = new JSONObject(created.body());
        assertThat(body.getString("key")).startsWith("pft_steps_").hasSize("pft_steps_".length() + 43);
        assertEquals("{\"exists\":true,\"createdAt\":\"2026-12-01T08:00:00Z\"}", api.get(KEY).body(), true);
    }

    @Test
    @DisplayName("SYNC-05, SYNC-06, SYNC-11a: steps without a date go to today, show in Progress, and mark the key used")
    void syncToday() throws JSONException {
        String key = newKey();
        jdbc.sql("INSERT INTO daily_log (user_id, log_date, weight_kg) SELECT id, DATE '2026-12-01', 94.5 FROM user_account")
                .update();

        HttpResponse<String> synced = sync(key, "{\"steps\":8123.4}");

        assertThat(synced.statusCode()).isEqualTo(200);
        assertEquals("{\"date\":\"2026-12-01\",\"steps\":8123}", synced.body(), true);
        assertThat(jdbc.sql("SELECT steps FROM daily_log WHERE log_date = DATE '2026-12-01'").query(Integer.class).single())
                .isEqualTo(8123);
        assertThat(jdbc.sql("SELECT weight_kg FROM daily_log WHERE log_date = DATE '2026-12-01'").query(Double.class).single())
                .isEqualTo(94.5);
        assertEquals("{\"exists\":true,\"createdAt\":\"2026-12-01T08:00:00Z\",\"lastUsedAt\":\"2026-12-01T08:00:00Z\"}",
                api.get(KEY).body(), true);
    }

    @Test
    @DisplayName("SYNC-07, SYNC-08: a date sends that day, and sending it again replaces the steps")
    void syncYesterday() throws JSONException {
        String key = newKey();

        sync(key, "{\"steps\":7000,\"date\":\"2026-11-30\"}");
        HttpResponse<String> again = sync(key, "{\"steps\":9500,\"date\":\"2026-11-30\"}");

        assertEquals("{\"date\":\"2026-11-30\",\"steps\":9500}", again.body(), true);
        assertThat(jdbc.sql("SELECT count(*) FROM daily_log").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    @DisplayName("SYNC-09: steps sent as text from Shortcuts are read; words, missing or too many steps are refused")
    void stepsValues() throws JSONException {
        String key = newKey();

        assertEquals("{\"steps\":4200}", sync(key, "{\"steps\":\"4200\"}").body(), false);
        for (String body : new String[] {"{\"steps\":\"many\"}", "{}", "{\"steps\":100001}", "{\"steps\":-5}",
                "{\"steps\":true}"}) {
            HttpResponse<String> refused = sync(key, body);
            assertThat(refused.statusCode()).as(body).isEqualTo(400);
            assertThat(code(refused)).as(body).isEqualTo("SYNC_STEPS_INVALID");
        }
    }

    @Test
    @DisplayName("SYNC-07: a future day or one more than 30 days back is refused")
    void dateOutOfRange() throws JSONException {
        String key = newKey();

        HttpResponse<String> future = sync(key, "{\"steps\":100,\"date\":\"2026-12-02\"}");
        HttpResponse<String> old = sync(key, "{\"steps\":100,\"date\":\"2026-10-31\"}");

        assertThat(future.statusCode()).isEqualTo(400);
        assertThat(code(future)).isEqualTo("SYNC_DATE_OUT_OF_RANGE");
        assertThat(code(old)).isEqualTo("SYNC_DATE_OUT_OF_RANGE");
    }

    @Test
    @DisplayName("SYNC-10, SYNC-04a: a wrong key, no key or the normal access token gets 401 SYNC_KEY_INVALID")
    void badKeys() throws JSONException {
        newKey();

        for (String bearer : new String[] {"pft_steps_guess", null, api.accessToken()}) {
            HttpResponse<String> refused = sync(bearer, "{\"steps\":100}");
            assertThat(refused.statusCode()).isEqualTo(401);
            assertEquals("""
                    {"code":"SYNC_KEY_INVALID","title":"This step sync key no longer works. Make a new one in Profile."}""",
                    refused.body(), false);
        }
    }

    @Test
    @DisplayName("SYNC-04a: the key cannot read data or call other endpoints")
    void keyOnlySendsSteps() throws JSONException {
        String key = newKey();
        ApiClient phone = new ApiClient(port());
        phone.useAccessToken(key);

        assertThat(phone.get("/api/progress").statusCode()).isEqualTo(401);
        assertThat(phone.get(KEY).statusCode()).isEqualTo(401);
    }

    @Test
    @DisplayName("SYNC-03, SYNC-04: a new key replaces the old one; a revoked key stops working")
    void replaceAndRevoke() throws JSONException {
        String old = newKey();
        String fresh = newKey();

        assertThat(sync(old, "{\"steps\":100}").statusCode()).isEqualTo(401);
        assertThat(sync(fresh, "{\"steps\":100}").statusCode()).isEqualTo(200);

        assertThat(api.delete(KEY).statusCode()).isEqualTo(204);

        assertThat(sync(fresh, "{\"steps\":100}").statusCode()).isEqualTo(401);
        assertEquals("{\"exists\":false}", api.get(KEY).body(), true);
    }

    @Test
    @DisplayName("SYNC-11: the 31st request within an hour gets 429 with Retry-After")
    void rateLimited() throws JSONException {
        String key = newKey();
        for (int request = 0; request < 30; request++) {
            assertThat(sync(key, "{\"steps\":100}").statusCode()).isEqualTo(200);
        }

        HttpResponse<String> limited = sync(key, "{\"steps\":100}");

        assertThat(limited.statusCode()).isEqualTo(429);
        assertThat(limited.headers().firstValue("Retry-After")).contains("3600");
        assertThat(code(limited)).isEqualTo("SYNC_RATE_LIMITED");
    }

    @Test
    @DisplayName("Security: the sync endpoint sends no CORS headers, so web pages cannot call it")
    void noCors() throws JSONException {
        String key = newKey();

        HttpResponse<String> fromBrowser = api.postFromPhone(SYNC, key, "{\"steps\":100}", "https://evil.example");

        assertThat(fromBrowser.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
    }

    @Test
    @DisplayName("PRIV-01j: the export has the key's dates and never the key")
    void exported() throws JSONException {
        String key = newKey();

        String export = api.get("/api/me/export").body();

        assertEquals("{\"stepSyncKey\":{\"createdAt\":\"2026-12-01T08:00:00Z\"}}", export, false);
        assertThat(export).doesNotContain(key);
    }
}
