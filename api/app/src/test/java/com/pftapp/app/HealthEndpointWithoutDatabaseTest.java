package com.pftapp.app;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import org.json.JSONException;

import java.io.IOException;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONAssert.assertEquals;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.datasource.url=jdbc:postgresql://localhost:1/unreachable",
                "spring.datasource.hikari.connection-timeout=500",
                "spring.flyway.enabled=false"
        })
class HealthEndpointWithoutDatabaseTest {

    @LocalServerPort
    private int port;

    @Test
    @DisplayName("SKL-02: the running API answers 503 DOWN when the database is unreachable")
    void answersDownWithoutDatabase() throws IOException, InterruptedException, JSONException {
        HttpResponse<String> response = HealthClient.get(port);

        assertThat(response.statusCode()).isEqualTo(503);
        assertEquals("{\"status\":\"DOWN\",\"database\":\"DOWN\"}", response.body(), true);
    }
}
