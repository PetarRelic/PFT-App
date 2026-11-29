package com.pftapp.application.health;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CheckHealthTest {

    @Test
    @DisplayName("SKL-01: reports UP when the database answers")
    void reportsUpWhenDatabaseAnswers() {
        CheckHealth checkHealth = new CheckHealth(() -> true);

        HealthReport report = checkHealth.check();

        assertThat(report).isEqualTo(new HealthReport(HealthStatus.UP, HealthStatus.UP));
    }

    @Test
    @DisplayName("SKL-02: reports DOWN when the database does not answer")
    void reportsDownWhenDatabaseDoesNotAnswer() {
        CheckHealth checkHealth = new CheckHealth(() -> false);

        HealthReport report = checkHealth.check();

        assertThat(report).isEqualTo(new HealthReport(HealthStatus.DOWN, HealthStatus.DOWN));
    }

    @Test
    @DisplayName("SKL-01: a report is up only when its status is UP")
    void reportKnowsWhetherItIsUp() {
        assertThat(new HealthReport(HealthStatus.UP, HealthStatus.UP).isUp()).isTrue();
        assertThat(new HealthReport(HealthStatus.DOWN, HealthStatus.DOWN).isUp()).isFalse();
    }
}
