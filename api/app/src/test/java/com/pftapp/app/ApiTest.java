package com.pftapp.app;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.time.Clock;
import java.time.Instant;

/** Base for tests of the running API against a real, migrated PostgreSQL, on a fixed day: 1 Dec 2026. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"pft.auth.jwt-secret=test-secret-with-at-least-thirty-two-bytes",
                // No test may reach the real AI, even with a key in a developer's .env file.
                "pft.ai-food-log.api-key="})
@EnabledIf("com.pftapp.app.TestPostgres#isAvailable")
@Import(ApiTest.FixedDay.class)
abstract class ApiTest {

    static final Instant TODAY = Instant.parse("2026-12-01T08:00:00Z");

    @LocalServerPort
    private int port;

    @Autowired
    protected JdbcClient jdbc;

    protected ApiClient api;

    protected int port() {
        return port;
    }

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        TestPostgres.register(registry);
    }

    @BeforeEach
    void cleanDatabase() {
        jdbc.sql("TRUNCATE user_account, login_attempt CASCADE").update();
        api = new ApiClient(port);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class FixedDay {

        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(TODAY, ClockConfiguration.USERS_ZONE);
        }
    }
}
