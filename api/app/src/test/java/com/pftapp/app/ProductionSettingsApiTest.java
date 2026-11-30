package com.pftapp.app;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.net.http.HttpResponse;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/** Production settings that code can prove (docs/specs/release.md, PROD). */
@Import(ProductionSettingsApiTest.Failing.class)
class ProductionSettingsApiTest extends ApiTest {

    private static final String SECRET_DETAIL = "SELECT password_hash FROM user_account WHERE email = 'petar@mail.com'";

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("PROD-2: the pool keeps no idle connections, so Neon can sleep while the API is idle")
    void poolLetsTheDatabaseSleep() {
        HikariDataSource pool = (HikariDataSource) dataSource;

        assertThat(pool.getMinimumIdle()).isZero();
        assertThat(Duration.ofMillis(pool.getIdleTimeout())).isLessThanOrEqualTo(Duration.ofMinutes(1));
    }

    @Test
    @DisplayName("PROD-5: an unexpected error answers 500 without stack trace, SQL, class names or the message")
    void errorsShowNoDetails() {
        api.signUp("petar@mail.com", "squat-every-day");

        HttpResponse<String> response = api.get("/api/test/failure");

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.body()).doesNotContain("SELECT", "password_hash", "Exception", "com.pftapp", "at ", "trace");
    }

    /** A test-only endpoint that fails the way a broken query would. */
    @TestConfiguration(proxyBeanMethods = false)
    static class Failing {

        @Bean
        FailingController failingController() {
            return new FailingController();
        }
    }

    @RestController
    static class FailingController {

        @GetMapping("/api/test/failure")
        String fail() {
            throw new IllegalStateException(SECRET_DETAIL);
        }
    }
}
