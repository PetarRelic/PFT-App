package com.pftapp.domain.stepsync;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class ReportedStepsTest {

    @ParameterizedTest(name = "{0} steps are saved as {1}")
    @CsvSource({"8123, 8123", "8123.0, 8123", "8123.4, 8123", "8123.6, 8124", "0, 0", "100000, 100000",
            "100000.4, 100000"})
    @DisplayName("SYNC-09: decimals from Shortcuts are rounded to whole steps")
    void rounded(double reported, int saved) {
        assertThat(ReportedSteps.toWholeSteps(reported)).isEqualTo(OptionalInt.of(saved));
    }

    @ParameterizedTest(name = "{0} is not allowed")
    @ValueSource(doubles = {-1, -0.6, 100000.5, 100001, Double.NaN, Double.POSITIVE_INFINITY})
    @DisplayName("SYNC-09: negative, larger than 100,000 or not a number is refused")
    void refused(double reported) {
        assertThat(ReportedSteps.toWholeSteps(reported)).isEmpty();
    }

    @Test
    @DisplayName("SYNC-09: a tiny negative rounding to 0 is allowed")
    void tinyNegative() {
        assertThat(ReportedSteps.toWholeSteps(-0.4)).isEqualTo(OptionalInt.of(0));
    }
}
