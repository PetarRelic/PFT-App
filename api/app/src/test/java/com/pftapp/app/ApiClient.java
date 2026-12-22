package com.pftapp.app;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Optional;

/**
 * Calls the running API like the web app does: keeps the access token from the last session response,
 * and keeps the refresh cookie by hand (Java's cookie store never sends Secure cookies over http).
 */
final class ApiClient {

    private final int port;
    private final HttpClient http = HttpClient.newHttpClient();
    private String accessToken;
    private String refreshCookie;

    ApiClient(int port) {
        this.port = port;
    }

    HttpResponse<String> get(String path) {
        return send(request(path).GET());
    }

    HttpResponse<String> post(String path, String json) {
        return send(request(path).POST(HttpRequest.BodyPublishers.ofString(json)));
    }

    HttpResponse<String> put(String path, String json) {
        return send(request(path).PUT(HttpRequest.BodyPublishers.ofString(json)));
    }

    HttpResponse<String> patch(String path, String json) {
        return send(request(path).method("PATCH", HttpRequest.BodyPublishers.ofString(json)));
    }

    HttpResponse<String> delete(String path) {
        return send(request(path).DELETE());
    }

    /** Like a phone's Shortcuts app: no session, only the given bearer value and an optional browser origin. */
    HttpResponse<String> postFromPhone(String path, String bearer, String json, String origin) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
        if (bearer != null) {
            builder.header("Authorization", "Bearer " + bearer);
        }
        if (origin != null) {
            builder.header("Origin", origin);
        }
        return send(builder);
    }

    HttpResponse<String> signUp(String email, String password) {
        return post("/api/auth/sign-up", credentials(email, password));
    }

    HttpResponse<String> logIn(String email, String password) {
        return post("/api/auth/login", credentials(email, password));
    }

    String refreshCookie() {
        return refreshCookie;
    }

    void useRefreshCookie(String value) {
        refreshCookie = value;
    }

    String accessToken() {
        return accessToken;
    }

    void useAccessToken(String value) {
        accessToken = value;
    }

    private HttpRequest.Builder request(String path) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (accessToken != null) {
            builder.header("Authorization", "Bearer " + accessToken);
        }
        if (refreshCookie != null) {
            builder.header("Cookie", "pft_refresh=" + refreshCookie);
        }
        return builder;
    }

    private HttpResponse<String> send(HttpRequest.Builder builder) {
        try {
            HttpResponse<String> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            remember(response);
            return response;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    private void remember(HttpResponse<String> response) {
        setCookieHeader(response).ifPresent(header -> refreshCookie = header.substring(
                header.indexOf('=') + 1, header.indexOf(';')));
        if (response.statusCode() < 300 && response.body().contains("\"accessToken\"")) {
            try {
                accessToken = new JSONObject(response.body()).getString("accessToken");
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    static Optional<String> setCookieHeader(HttpResponse<String> response) {
        return response.headers().firstValue("Set-Cookie");
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }
}
