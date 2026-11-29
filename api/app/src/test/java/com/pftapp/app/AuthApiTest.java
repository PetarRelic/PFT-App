package com.pftapp.app;

import org.json.JSONException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpResponse;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

class AuthApiTest extends ApiTest {

    private static final String EMAIL = "petar@mail.com";
    private static final String PASSWORD = "squat-every-day";

    @Test
    @DisplayName("ACC-01a, AUT-2: sign-up answers 201 with an access token and a protected refresh cookie")
    void signUp() {
        HttpResponse<String> response = api.signUp(EMAIL, PASSWORD);

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(response.body()).contains("\"expiresInSeconds\":900");
        assertThat(ApiClient.setCookieHeader(response).orElseThrow())
                .startsWith("pft_refresh=")
                .contains("Path=/api/auth", "Max-Age=2592000", "Secure", "HttpOnly", "SameSite=Strict");
    }

    @Test
    @DisplayName("ACC-01f: the database holds an Argon2id hash, not the password")
    void storesArgon2Hash() {
        api.signUp(EMAIL, PASSWORD);

        String hash = jdbc.sql("SELECT password_hash FROM user_account").query(String.class).single();
        assertThat(hash).startsWith("$argon2id$").doesNotContain(PASSWORD);
    }

    @Test
    @DisplayName("ACC-01b: a second sign-up with the same email answers 409 EMAIL_TAKEN")
    void emailTaken() throws JSONException {
        api.signUp(EMAIL, PASSWORD);

        HttpResponse<String> response = api.signUp(" Petar@Mail.com", PASSWORD);

        assertThat(response.statusCode()).isEqualTo(409);
        assertEquals("{\"code\":\"EMAIL_TAKEN\"}", response.body(), false);
    }

    @Test
    @DisplayName("ACC-01c, ACC-01e: a bad email and a short password answer 400 with both problems")
    void invalidInput() throws JSONException {
        HttpResponse<String> response = api.signUp("petar", "short");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.headers().firstValue("Content-Type")).contains("application/problem+json");
        assertEquals("""
                {"code":"INVALID_INPUT","errors":[
                  {"rule":"FORMAT","field":"email"},
                  {"rule":"LENGTH","field":"password","min":10,"max":128}]}
                """, response.body(), false);
    }

    @Test
    @DisplayName("ACC-02a: login answers 200 with a new session")
    void logIn() {
        api.signUp(EMAIL, PASSWORD);
        api.useAccessToken(null);

        HttpResponse<String> response = api.logIn(EMAIL, PASSWORD);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(api.get("/api/me").statusCode()).isEqualTo(200);
    }

    @Test
    @DisplayName("ACC-02b: a wrong password and an unknown email both answer 401 BAD_CREDENTIALS")
    void badCredentials() throws JSONException {
        api.signUp(EMAIL, PASSWORD);

        HttpResponse<String> wrongPassword = api.logIn(EMAIL, "wrong-password");
        HttpResponse<String> unknownEmail = api.logIn("nobody@mail.com", PASSWORD);

        assertThat(wrongPassword.statusCode()).isEqualTo(401);
        assertEquals("{\"code\":\"BAD_CREDENTIALS\"}", wrongPassword.body(), false);
        assertThat(unknownEmail.body()).isEqualTo(wrongPassword.body());
    }

    @Test
    @DisplayName("ACC-02c: the sixth try after 5 failures answers 429 with Retry-After of 15 minutes")
    void tooManyAttempts() throws JSONException {
        api.signUp(EMAIL, PASSWORD);
        IntStream.range(0, 5).forEach(i -> api.logIn(EMAIL, "wrong-password"));

        HttpResponse<String> response = api.logIn(EMAIL, PASSWORD);

        assertThat(response.statusCode()).isEqualTo(429);
        assertThat(response.headers().firstValue("Retry-After")).contains("900");
        assertEquals("{\"code\":\"TOO_MANY_ATTEMPTS\"}", response.body(), false);
    }

    @Test
    @DisplayName("AUT-5: without a valid access token, protected endpoints answer 401 UNAUTHORIZED")
    void protectedEndpoints() throws JSONException {
        HttpResponse<String> noToken = api.get("/api/me");
        api.useAccessToken("not-a-jwt");
        HttpResponse<String> badToken = api.get("/api/profile");

        assertThat(noToken.statusCode()).isEqualTo(401);
        assertEquals("{\"code\":\"UNAUTHORIZED\"}", noToken.body(), false);
        assertThat(badToken.statusCode()).isEqualTo(401);
    }

    @Test
    @DisplayName("AUT-3, AUT-4: refresh swaps the cookie for a new one; the old one then ends every session")
    void refreshRotates() throws JSONException {
        api.signUp(EMAIL, PASSWORD);
        String first = api.refreshCookie();

        HttpResponse<String> refreshed = api.post("/api/auth/refresh", "");
        String second = api.refreshCookie();
        api.useRefreshCookie(first);
        HttpResponse<String> reused = api.post("/api/auth/refresh", "");
        api.useRefreshCookie(second);
        HttpResponse<String> afterReuse = api.post("/api/auth/refresh", "");

        assertThat(refreshed.statusCode()).isEqualTo(200);
        assertThat(second).isNotEqualTo(first);
        assertThat(reused.statusCode()).isEqualTo(401);
        assertEquals("{\"code\":\"SESSION_EXPIRED\"}", reused.body(), false);
        assertThat(afterReuse.statusCode()).isEqualTo(401);
    }

    @Test
    @DisplayName("ACC-02e: logout answers 204, clears the cookie and ends that session")
    void logOut() {
        api.signUp(EMAIL, PASSWORD);
        String cookie = api.refreshCookie();

        HttpResponse<String> response = api.post("/api/auth/logout", "");
        api.useRefreshCookie(cookie);

        assertThat(response.statusCode()).isEqualTo(204);
        assertThat(ApiClient.setCookieHeader(response).orElseThrow()).contains("Max-Age=0");
        assertThat(api.post("/api/auth/refresh", "").statusCode()).isEqualTo(401);
    }

    @Test
    @DisplayName("ACC-03a, ACC-03b: deletion needs the exact email, then the old token reaches nothing")
    void deleteAccount() throws JSONException {
        api.signUp(EMAIL, PASSWORD);

        HttpResponse<String> mismatch = api.post("/api/me/deletion", "{\"confirmEmail\":\"petar@mail.co\"}");
        HttpResponse<String> deleted = api.post("/api/me/deletion", "{\"confirmEmail\":\"Petar@mail.com\"}");

        assertThat(mismatch.statusCode()).isEqualTo(400);
        assertEquals("{\"code\":\"CONFIRMATION_MISMATCH\"}", mismatch.body(), false);
        assertThat(deleted.statusCode()).isEqualTo(204);
        assertThat(api.get("/api/me").statusCode()).isEqualTo(401);
        assertThat(jdbc.sql("SELECT count(*) FROM user_account").query(Long.class).single()).isZero();
    }
}
