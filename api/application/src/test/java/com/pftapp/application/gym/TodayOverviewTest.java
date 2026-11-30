package com.pftapp.application.gym;

import com.pftapp.application.account.UserId;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static com.pftapp.application.gym.GymFixtures.onboardedUser;
import static com.pftapp.application.gym.GymFixtures.training;
import static org.assertj.core.api.Assertions.assertThat;

/** DAT-1 of milestone 7: what the Today screen needs besides the day itself (HOME-01a, HOME-01d). */
class TodayOverviewTest {

    private final TestApplication app = new TestApplication();

    private UserId beginnerOnFourDays() {
        return onboardedUser(app, "petar@mail.com", training(4, Experience.BEGINNER));
    }

    @Test
    @DisplayName("HOME-01a: Today carries the plan week, counted from the plan start")
    void home01aWeekNumber() {
        UserId user = beginnerOnFourDays();
        app.clock.advance(Duration.ofDays(7));

        assertThat(app.showPlan.today(user).weekNumber()).hasValue(2);
    }

    @Test
    @DisplayName("HOME-01a: with the app's plan switched off there is no plan week")
    void home01aNoWeekWithoutPlan() {
        UserId user = beginnerOnFourDays();
        app.followPlan.set(user, false);

        assertThat(app.showPlan.today(user).weekNumber()).isEmpty();
    }

    @Test
    @DisplayName("HOME-01d: on a training day Today says which of the week's sessions this is")
    void home01dSessionOfWeek() {
        UserId user = beginnerOnFourDays();

        assertThat(app.showPlan.today(user).sessionOfWeek()).contains(new SessionOfWeek(2, 4));
    }

    @Test
    @DisplayName("HOME-01d: a rest day has no session place")
    void home01dRestDay() {
        UserId user = beginnerOnFourDays();
        app.clock.advance(Duration.ofDays(1));

        assertThat(app.showPlan.today(user).sessionOfWeek()).isEmpty();
    }

    @Test
    @DisplayName("HOME-01d: cardio days are neither counted nor given a place")
    void home01dCardio() {
        UserId user = onboardedUser(app, "petar@mail.com", training(5, Experience.BEGINNER));

        assertThat(app.showPlan.today(user).sessionOfWeek()).contains(new SessionOfWeek(2, 4));
        app.clock.advance(Duration.ofDays(1));
        assertThat(app.showPlan.today(user).sessionOfWeek()).isEmpty();
    }

    @Test
    @DisplayName("HOME-01d: Today carries the session length chosen in onboarding")
    void home01dSessionMinutes() {
        UserId user = beginnerOnFourDays();

        assertThat(app.showPlan.today(user).sessionMinutes()).isEqualTo(60);
    }
}
