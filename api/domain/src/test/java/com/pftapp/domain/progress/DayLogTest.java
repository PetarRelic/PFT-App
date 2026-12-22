package com.pftapp.domain.progress;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class DayLogTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final DayLog FULL = new DayLog(TODAY, OptionalDouble.of(95), OptionalDouble.of(100), OptionalInt.of(8000),
            Sleep.of(7.5, 4));

    @Test
    @DisplayName("LOG-6: a change replaces only the values it has")
    void changedBy() {
        DayLog weight = DayLog.emptyOn(TODAY).withWeight(94);
        DayLog quality = DayLog.emptyOn(TODAY).withSleep(new Sleep(OptionalDouble.empty(), OptionalInt.of(2)));

        assertThat(FULL.changedBy(weight)).isEqualTo(FULL.withWeight(94));
        assertThat(FULL.changedBy(quality)).isEqualTo(FULL.withSleep(Sleep.of(7.5, 2)));
        assertThat(FULL.changedBy(DayLog.emptyOn(TODAY))).isEqualTo(FULL);
        assertThat(DayLog.emptyOn(TODAY).changedBy(FULL)).isEqualTo(FULL);
    }

    @Test
    @DisplayName("SYNC-08, LOG-4: new steps or a new weight keep the day's other values, sleep included")
    void keepsTheRest() {
        assertThat(FULL.withSteps(9000)).isEqualTo(new DayLog(TODAY, OptionalDouble.of(95), OptionalDouble.of(100),
                OptionalInt.of(9000), Sleep.of(7.5, 4)));
        assertThat(FULL.withWeight(94).sleep()).isEqualTo(Sleep.of(7.5, 4));
    }
}
