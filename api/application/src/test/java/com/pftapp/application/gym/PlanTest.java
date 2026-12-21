package com.pftapp.application.gym;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.StepMissingException;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.gym.MuscleGroup;
import com.pftapp.domain.gym.ScheduleConflict;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SuggestionReason;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.Duration;
import java.util.List;

import static com.pftapp.application.gym.GymFixtures.MONDAY;
import static com.pftapp.application.gym.GymFixtures.TUESDAY;
import static com.pftapp.application.gym.GymFixtures.onboardedUser;
import static com.pftapp.application.gym.GymFixtures.training;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlanTest {

    private final TestApplication app = new TestApplication();

    private UserId beginnerOnFourDays() {
        return onboardedUser(app, "petar@mail.com", training(4, Experience.BEGINNER));
    }

    @Test
    @DisplayName("GYM-01a: the week has Monday to Sunday with the SPL-1 sessions on the SPL-2 days")
    void gym01a() {
        UserId user = beginnerOnFourDays();

        WeekView week = app.showPlan.week(user, TUESDAY);

        assertThat(week.weekStart()).isEqualTo(MONDAY);
        assertThat(week.weekNumber()).isEqualTo(1);
        assertThat(week.days()).hasSize(7);
        assertThat(week.days()).extracting(day -> day.session().map(SessionView::type).orElse(null))
                .containsExactly(SessionType.UPPER, SessionType.LOWER, null, SessionType.UPPER, SessionType.LOWER, null, null);
        assertThat(week.trainingDays()).containsExactly(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.THURSDAY,
                DayOfWeek.FRIDAY);
    }

    @Test
    @DisplayName("GYM-02a: on a training day Today shows the session with sets, target reps and weight")
    void gym02a() {
        UserId user = beginnerOnFourDays();

        TodayView today = app.showPlan.today(user);

        assertThat(today.date()).isEqualTo(TUESDAY);
        assertThat(today.day().status()).isEqualTo(DayStatus.PLANNED);
        SessionView session = today.day().session().orElseThrow();
        assertThat(session.type()).isEqualTo(SessionType.LOWER);
        ExerciseView first = session.exercises().getFirst();
        assertThat(first.exerciseId()).isEqualTo("barbell-back-squat");
        assertThat(first.nameSr()).isEqualTo("Čučanj sa šipkom");
        assertThat(first.primaryMuscle()).isEqualTo(MuscleGroup.QUADS);
        assertThat(first.secondaryMuscles()).containsExactly(MuscleGroup.HAMSTRINGS_GLUTES, MuscleGroup.CORE);
        assertThat(first.suggestion().reason()).isEqualTo(SuggestionReason.FIRST_TIME);
        assertThat(first.suggestion().targetReps()).hasSize(first.prescription().sets());
        assertThat(first.lastResult()).isEmpty();
        assertThat(today.stepTarget()).isEqualTo(8000);
    }

    @Test
    @DisplayName("GYM-02b: on a rest day Today shows the next session")
    void gym02b() {
        UserId user = beginnerOnFourDays();
        app.clock.advance(Duration.ofDays(1));

        TodayView today = app.showPlan.today(user);

        assertThat(today.day().status()).isEqualTo(DayStatus.REST);
        assertThat(today.next()).contains(new NextSession(TUESDAY.plusDays(2), SessionType.UPPER));
    }

    @Test
    @DisplayName("GYM-02b: the next session can be in the next week")
    void gym02bNextWeek() {
        UserId user = beginnerOnFourDays();
        app.clock.advance(Duration.ofDays(4));

        assertThat(app.showPlan.today(user).next()).contains(new NextSession(MONDAY.plusWeeks(1), SessionType.UPPER));
    }

    @Test
    @DisplayName("GYM-02c: a cardio day shows cardio and the step target")
    void gym02c() {
        UserId user = onboardedUser(app, "petar@mail.com", training(5, Experience.BEGINNER));
        app.clock.advance(Duration.ofDays(1));

        TodayView today = app.showPlan.today(user);

        assertThat(today.day().status()).isEqualTo(DayStatus.CARDIO);
        assertThat(today.day().session().orElseThrow().type()).isEqualTo(SessionType.CARDIO);
        assertThat(today.stepTarget()).isEqualTo(8000);
    }

    @Test
    @DisplayName("GYM-02d, PRG-g: week 6 of an intermediate is a deload with half the sets and 2 more RIR")
    void gym02d() {
        UserId user = onboardedUser(app, "petar@mail.com", training(4, Experience.INTERMEDIATE));

        WeekView week = app.showPlan.week(user, MONDAY.plusWeeks(5));

        assertThat(week.weekNumber()).isEqualTo(6);
        assertThat(week.deload()).isTrue();
        ExerciseView first = week.days().getFirst().session().orElseThrow().exercises().getFirst();
        assertThat(first.prescription().rirMin()).isEqualTo(3);
        assertThat(first.suggestion().reason()).isEqualTo(SuggestionReason.DELOAD);
        assertThat(app.showPlan.week(user, MONDAY.plusWeeks(4)).deload()).isFalse();
    }

    @Test
    @DisplayName("GYM-01g: a profile edit weeks later does not move week 1, so the deload week stays in week 6")
    void gym01gProfileEdit() {
        UserId user = onboardedUser(app, "petar@mail.com", training(4, Experience.INTERMEDIATE));
        app.clock.advance(Duration.ofDays(14));

        app.saveAnswers.saveGoal(user, new GoalChoice(83, Pace.HALF_PERCENT));

        WeekView week = app.showPlan.week(user, MONDAY.plusWeeks(5));
        assertThat(week.weekNumber()).isEqualTo(6);
        assertThat(week.deload()).isTrue();
    }

    @Test
    @DisplayName("GYM-01a: there is no plan before the questionnaire is complete")
    void noPlanBeforeOnboarding() {
        app.signUp.signUp("new@mail.com", "squat-every-day");
        UserId user = app.accounts.findByEmail(new EmailAddress("new@mail.com")).orElseThrow().id();

        assertThatThrownBy(() -> app.showPlan.today(user)).isInstanceOf(StepMissingException.class);
    }

    @Test
    @DisplayName("GYM-06a: moved days keep the session order")
    void gym06a() {
        UserId user = beginnerOnFourDays();

        app.moveTrainingDays.move(user, List.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY));

        WeekView week = app.showPlan.week(user, TUESDAY);
        assertThat(week.days()).extracting(day -> day.session().map(SessionView::type).orElse(null))
                .containsExactly(SessionType.UPPER, null, SessionType.LOWER, null, SessionType.UPPER, SessionType.LOWER, null);
    }

    @Test
    @DisplayName("GYM-06b, SPL-d: a beginner cannot lift Monday to Thursday")
    void gym06b() {
        UserId user = beginnerOnFourDays();

        assertThatThrownBy(() -> app.moveTrainingDays.move(user,
                List.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY)))
                .isInstanceOfSatisfying(ScheduleConflictException.class, e -> assertThat(e.conflicts())
                        .extracting(ScheduleConflict::reason)
                        .containsExactly(ScheduleConflict.Reason.TOO_MANY_DAYS_IN_A_ROW));
        assertThat(app.showPlan.week(user, TUESDAY).trainingDays()).containsExactly(DayOfWeek.MONDAY, DayOfWeek.TUESDAY,
                DayOfWeek.THURSDAY, DayOfWeek.FRIDAY);
    }

    @Test
    @DisplayName("GYM-06a: the number of moved days must match my training days, each day once")
    void gym06aCount() {
        UserId user = beginnerOnFourDays();

        assertThatThrownBy(() -> app.moveTrainingDays.move(user, List.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY)))
                .isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.moveTrainingDays.move(user,
                List.of(DayOfWeek.MONDAY, DayOfWeek.MONDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY)))
                .isInstanceOf(InvalidInputException.class);
    }

    @Test
    @DisplayName("GYM-06c: changing the number of training days brings back the default days")
    void gym06c() {
        UserId user = beginnerOnFourDays();
        app.moveTrainingDays.move(user, List.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY));

        app.saveAnswers.saveTraining(user, training(3, Experience.BEGINNER));

        assertThat(app.showPlan.week(user, TUESDAY).trainingDays())
                .containsExactly(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY);
    }

    @Test
    @DisplayName("GYM-01i: a profile change applies to the plan right away")
    void gym01i() {
        UserId user = beginnerOnFourDays();

        app.saveAnswers.saveTraining(user, training(6, Experience.INTERMEDIATE));

        assertThat(app.showPlan.week(user, TUESDAY.plusWeeks(1)).days().getFirst().session().orElseThrow().type())
                .isEqualTo(SessionType.PUSH);
    }

    @Test
    @DisplayName("GYM-07g: with the app's plan switched off there are no planned sessions")
    void gym07g() {
        UserId user = beginnerOnFourDays();

        app.followPlan.set(user, false);

        WeekView week = app.showPlan.week(user, TUESDAY);
        assertThat(week.followPlan()).isFalse();
        assertThat(week.days()).allSatisfy(day -> {
            assertThat(day.session()).isEmpty();
            assertThat(day.status()).isEqualTo(DayStatus.REST);
        });
        assertThat(app.showPlan.today(user).next()).isEmpty();

        app.followPlan.set(user, true);
        assertThat(app.showPlan.week(user, TUESDAY).days().getFirst().session()).isPresent();
    }

    @Test
    @DisplayName("GYM-01h: the week carries the groups out of range")
    void volumeFlags() {
        UserId user = onboardedUser(app, "petar@mail.com",
                new com.pftapp.domain.onboarding.TrainingChoice(2, 30, Experience.BEGINNER,
                        java.util.EnumSet.of(com.pftapp.domain.onboarding.Equipment.DUMBBELLS,
                                com.pftapp.domain.onboarding.Equipment.BENCH)));

        assertThat(app.showPlan.week(user, TUESDAY).volumeFlags()).isNotEmpty();
    }
}
