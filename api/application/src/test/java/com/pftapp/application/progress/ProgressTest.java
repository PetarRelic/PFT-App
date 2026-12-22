package com.pftapp.application.progress;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.onboarding.HealthAnswer;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Disclaimer;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Sex;
import com.pftapp.domain.progress.CheckInResult;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.LogField;
import com.pftapp.domain.progress.LogProblem;
import com.pftapp.domain.progress.Sleep;
import com.pftapp.domain.progress.Trend;
import com.pftapp.domain.progress.WeekSleep;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Progress on Tuesday 1 Dec 2026 for a man who started at 95 kg that day. The last finished week is 23 to 29 Nov. */
class ProgressTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final LocalDate WEEK = LocalDate.of(2026, 11, 23);

    private final TestApplication app = new TestApplication();
    private final UserId user = onboarded("petar@mail.com");

    private UserId onboarded(String email) {
        app.signUp.signUp(email, "squat-every-day");
        UserId id = app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
        app.saveAnswers.saveBody(id, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE));
        app.saveAnswers.saveGoal(id, new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT));
        app.saveAnswers.saveTraining(id, new TrainingChoice(4, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class)));
        app.saveAnswers.saveFood(id, new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(), 4, CarbStyle.BALANCED));
        app.saveAnswers.saveHealth(id, new HealthAnswer(Set.of(), Disclaimer.CURRENT_VERSION));
        app.completeOnboarding.complete(id);
        return id;
    }

    private static DayLog weight(LocalDate date, double kg) {
        return new DayLog(date, OptionalDouble.of(kg), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);
    }

    /** Seven weigh-ins at the same weight in each of the three weeks before today's week. */
    private void threeWeeks(double twoWeeksAgo, double lastWeek, double thisWeek) {
        double[] averages = {twoWeeksAgo, lastWeek, thisWeek};
        for (int week = 0; week < 3; week++) {
            for (int day = 0; day < 7; day++) {
                app.dailyLogs.save(user, weight(WEEK.minusWeeks(2 - week).plusDays(day), averages[week]));
            }
        }
    }

    /** DAY-7, DAY-8: 2,400 kcal eaten on every day from two weeks before WEEK to three weeks after it. */
    private void logFoodEveryDay() {
        for (int day = -14; day < 28; day++) {
            app.foodEntries.save(user, new FoodEntry(UUID.randomUUID(), WEEK.plusDays(day), MealType.LUNCH, EntryKind.FOOD,
                    "chicken-breast", "Pileći file", "Chicken breast", 2000, new Nutrients(2400, 450, 52, 0, 0), true, false));
        }
    }

    private CheckInView checkIn() {
        return app.showProgress.overview(user, ChartRange.FOUR_WEEKS).checkIn().orElseThrow();
    }

    @Test
    @DisplayName("LOG-3: the onboarding weight is the first weight entry, on the plan date")
    void log3() {
        assertThat(app.dailyLogs.all(user)).containsExactly(weight(TODAY, 95));
    }

    @Test
    @DisplayName("LOG-4: changing the weight in Profile saves it as today's weight entry, keeping the day's other values")
    void log4() {
        app.logDay.save(user, new DayLog(TODAY, OptionalDouble.of(95), OptionalDouble.of(100), OptionalInt.of(5000), Sleep.NOT_LOGGED));

        app.saveAnswers.saveBody(user, new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 94, ActivityLevel.MODERATE));

        assertThat(app.dailyLogs.all(user))
                .containsExactly(new DayLog(TODAY, OptionalDouble.of(94), OptionalDouble.of(100), OptionalInt.of(5000), Sleep.NOT_LOGGED));
    }

    @Test
    @DisplayName("PROG-01a: a second entry on the same day replaces the first; values are kept to 0.1")
    void prog01a() {
        app.logDay.save(user, weight(TODAY, 94.46));

        assertThat(app.dailyLogs.all(user)).containsExactly(weight(TODAY, 94.5));
    }

    @Test
    @DisplayName("PROG-01b, PROG-01d: a broken rule saves nothing and reports every problem")
    void prog01b() {
        DayLog old = new DayLog(TODAY.minusDays(31), OptionalDouble.of(20), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);

        assertThatThrownBy(() -> app.logDay.save(user, old))
                .isInstanceOfSatisfying(LogInvalidException.class, e -> assertThat(e.problems())
                        .containsExactly(LogProblem.dateOutOfRange(), LogProblem.outOfRange(LogField.WEIGHT)));
        assertThat(app.dailyLogs.all(user)).hasSize(1);
    }

    @Test
    @DisplayName("PROG-01c: a day can be deleted within the 30 days; deleting an older day is refused")
    void prog01c() {
        app.logDay.delete(user, TODAY);

        assertThat(app.dailyLogs.all(user)).isEmpty();
        assertThatThrownBy(() -> app.logDay.delete(user, TODAY.minusDays(31))).isInstanceOf(LogInvalidException.class);
    }

    @Test
    @DisplayName("LOG-5: each user sees only their own entries")
    void log5() {
        UserId other = onboarded("ana@mail.com");
        app.logDay.save(other, weight(TODAY.minusDays(1), 70));

        assertThat(app.showProgress.overview(user, ChartRange.ALL).days()).hasSize(1);
    }

    @Test
    @DisplayName("PROG-02: the overview has the chart days in the range, the tiles, the goal and the targets")
    void prog02() {
        app.logDay.save(user, weight(TODAY.minusDays(30), 97));
        app.logDay.save(user, weight(TODAY.minusDays(1), 95.4));

        ProgressView fourWeeks = app.showProgress.overview(user, ChartRange.FOUR_WEEKS);
        ProgressView all = app.showProgress.overview(user, ChartRange.ALL);

        assertThat(fourWeeks.days()).extracting(day -> day.log().date()).containsExactly(TODAY.minusDays(1), TODAY);
        assertThat(all.days()).hasSize(3);
        assertThat(fourWeeks.today()).isEqualTo(TODAY);
        assertThat(fourWeeks.goalWeightKg()).isEqualTo(85);
        assertThat(fourWeeks.currentAverageKg()).hasValue(95.2);
        assertThat(fourWeeks.sinceStartKg()).hasValue(-1.8);
        assertThat(fourWeeks.latestWeightKg()).hasValue(95.0);
        assertThat(fourWeeks.targetKcal()).isEqualTo(2210);
        assertThat(fourWeeks.stepTarget()).isEqualTo(8000);
        assertThat(fourWeeks.firstWeek()).contains(LocalDate.of(2026, 10, 26));
        assertThat(fourWeeks.lastFinishedWeek()).contains(WEEK);
    }

    @Test
    @DisplayName("PROG-03a: with no finished week since the first entry there is no summary and no check-in")
    void noFinishedWeekYet() {
        ProgressView progress = app.showProgress.overview(user, ChartRange.FOUR_WEEKS);

        assertThat(progress.lastFinishedWeek()).isEmpty();
        assertThat(progress.checkIn()).isEmpty();
    }

    @Test
    @DisplayName("PROG-05b: the waist card shows until a waist is logged in the last 7 days")
    void prog05b() {
        assertThat(app.showProgress.overview(user, ChartRange.FOUR_WEEKS).waistDue()).isTrue();

        app.logDay.save(user, new DayLog(TODAY, OptionalDouble.of(95), OptionalDouble.of(101), OptionalInt.empty(), Sleep.NOT_LOGGED));

        assertThat(app.showProgress.overview(user, ChartRange.FOUR_WEEKS).waistDue()).isFalse();
    }

    @Test
    @DisplayName("CHK-2: with fewer than 4 weigh-ins a week the check-in is INSUFFICIENT_DATA")
    void chk2() {
        app.logDay.save(user, weight(WEEK, 95));

        CheckInView checkIn = checkIn();

        assertThat(checkIn.weekStart()).isEqualTo(WEEK);
        assertThat(checkIn.checkIn().result()).isEqualTo(CheckInResult.INSUFFICIENT_DATA);
        assertThat(checkIn.checkIn().weighInsNeeded()).isEqualTo(4);
        assertThat(checkIn.suggestion()).isEmpty();
    }

    @Test
    @DisplayName("ADJ-9, decision 2: a flat scale without food logging gives LOG_FOOD_FIRST and no suggestion")
    void logFoodFirst() {
        threeWeeks(95.2, 95.1, 95.0);

        CheckInView checkIn = checkIn();

        assertThat(checkIn.checkIn().result()).isEqualTo(CheckInResult.LOG_FOOD_FIRST);
        assertThat(checkIn.suggestion()).isEmpty();
    }

    @Test
    @DisplayName("PROG-04a: a flat scale with food logged suggests 2210 to 2110 kcal")
    void prog04a() {
        threeWeeks(95.2, 95.1, 95.0);
        logFoodEveryDay();

        CheckInView checkIn = checkIn();

        assertThat(checkIn.checkIn().result()).isEqualTo(CheckInResult.TOO_SLOW);
        assertThat(checkIn.suggestion()).contains(new SuggestedChange(-100, 0, 2110, 8000));
        assertThat(checkIn.accepted()).isEmpty();
    }

    @Test
    @DisplayName("PROG-04b: an accepted change moves the target and macros everywhere")
    void prog04b() {
        threeWeeks(95.2, 95.1, 95.0);
        logFoodEveryDay();

        CheckInView answered = app.answerCheckIn.answer(user, WEEK, true);

        assertThat(answered.accepted()).contains(true);
        assertThat(app.showTargets.current(user).targetKcal()).isEqualTo(2110);
        assertThat(app.showTargets.current(user).macros().trainingDay().kcal()).isEqualTo(2110);
        assertThat(app.showProgress.overview(user, ChartRange.FOUR_WEEKS).targetKcal()).isEqualTo(2110);
    }

    @Test
    @DisplayName("PROG-04c: Not now saves the answer and changes nothing")
    void prog04c() {
        threeWeeks(95.2, 95.1, 95.0);
        logFoodEveryDay();

        app.answerCheckIn.answer(user, WEEK, false);

        assertThat(checkIn().accepted()).contains(false);
        assertThat(app.showTargets.current(user).targetKcal()).isEqualTo(2210);
    }

    @Test
    @DisplayName("PROG-04d: a second answer, an answer to another week, or one with nothing suggested is refused")
    void prog04d() {
        threeWeeks(95.2, 95.1, 95.0);
        assertThatThrownBy(() -> app.answerCheckIn.answer(user, WEEK, true)).isInstanceOf(SuggestionClosedException.class);

        logFoodEveryDay();
        app.answerCheckIn.answer(user, WEEK, true);

        assertThatThrownBy(() -> app.answerCheckIn.answer(user, WEEK, false)).isInstanceOf(SuggestionClosedException.class);
        assertThatThrownBy(() -> app.answerCheckIn.answer(user, WEEK.minusWeeks(1), true))
                .isInstanceOf(SuggestionClosedException.class);
        assertThat(app.showTargets.current(user).targetKcal()).isEqualTo(2110);
    }

    @Test
    @DisplayName("PROG-04e: a profile edit works out CAL again and keeps the accepted changes on top")
    void prog04e() {
        threeWeeks(95.2, 95.1, 95.0);
        logFoodEveryDay();
        app.answerCheckIn.answer(user, WEEK, true);

        app.saveAnswers.saveGoal(user, new GoalChoice(85, Pace.HALF_PERCENT));

        assertThat(app.showTargets.current(user).targetKcal()).isEqualTo(2430 - 100);
        assertThat(app.showTargets.preview(user, new GoalChoice(85, Pace.HALF_PERCENT)).targetKcal()).isEqualTo(2330);
    }

    @Test
    @DisplayName("CHK-5: after an accepted change, nothing is suggested until two full weeks on the new target")
    void chk5() {
        threeWeeks(95.2, 95.1, 95.0);
        logFoodEveryDay();
        app.answerCheckIn.answer(user, WEEK, true);
        for (int day = 7; day < 28; day++) {
            app.dailyLogs.save(user, weight(WEEK.plusDays(day), 95.0));
        }

        app.clock.advance(Duration.ofDays(14));
        CheckInView afterOneWeekOnTarget = checkIn();
        app.clock.advance(Duration.ofDays(7));
        CheckInView afterTwoWeeksOnTarget = checkIn();

        assertThat(afterOneWeekOnTarget.weekStart()).isEqualTo(WEEK.plusWeeks(2));
        assertThat(afterOneWeekOnTarget.waiting()).isTrue();
        assertThat(afterOneWeekOnTarget.suggestion()).isEmpty();
        assertThat(afterTwoWeeksOnTarget.waiting()).isFalse();
        assertThat(afterTwoWeeksOnTarget.suggestion()).contains(new SuggestedChange(-100, 0, 2010, 8000));
    }

    @Test
    @DisplayName("CHK-7: a week average 2 kg or more under the profile weight becomes the profile weight, once")
    void chk7() {
        threeWeeks(93.5, 93.2, 92.94);

        app.logDay.save(user, weight(TODAY, 92.5));
        app.logDay.save(user, weight(TODAY, 92.4));

        assertThat(app.saveAnswers.load(user).body().orElseThrow().weightKg()).isEqualTo(92.9);
        assertThat(app.planChanges.all(user)).hasSize(1);
        CheckInView checkIn = checkIn();
        int newTarget = app.showTargets.current(user).targetKcal();
        assertThat(newTarget).isLessThan(2210);
        assertThat(checkIn.newWeight()).contains(new NewWeight(92.9, newTarget));
    }

    @Test
    @DisplayName("PROG-03: the week summary has weight, sessions, top sets, steps and waist")
    void prog03() {
        LocalDate monday = LocalDate.of(2026, 11, 30);
        app.clock.advance(Duration.ofDays(7));
        app.dailyLogs.save(user, new DayLog(monday, OptionalDouble.of(94.0), OptionalDouble.of(99.0),
                OptionalInt.of(8000), Sleep.NOT_LOGGED));
        app.dailyLogs.save(user, new DayLog(monday.plusDays(2), OptionalDouble.of(94.2), OptionalDouble.empty(),
                OptionalInt.of(9000), Sleep.NOT_LOGGED));
        app.dailyLogs.save(user, new DayLog(monday.minusDays(1), OptionalDouble.empty(), OptionalDouble.of(100.0),
                OptionalInt.empty(), Sleep.NOT_LOGGED));
        app.workouts.save(user, workout(monday, Optional.of(SessionType.UPPER), "dumbbell-bench-press", SetResult.of(30, 10)));
        app.workouts.save(user, workout(monday.plusDays(2), Optional.empty(), "dumbbell-bench-press", SetResult.of(32, 8)));

        WeekSummaryView week = app.showWeek.summary(user, monday);

        assertThat(week.averageKg()).hasValue(94.4);
        assertThat(week.weighIns()).isEqualTo(3);
        assertThat(week.weightChangeKg()).isEmpty();
        assertThat(week.followPlan()).isTrue();
        assertThat(week.sessionsDone()).isEqualTo(1);
        assertThat(week.sessionsPlanned()).isEqualTo(4);
        assertThat(week.ownWorkouts()).isEqualTo(1);
        assertThat(week.topSets()).hasSize(1);
        TopSetView bench = week.topSets().getFirst();
        assertThat(bench.set().loadKg()).hasValue(32.0);
        assertThat(bench.set().trend()).isEqualTo(Trend.NEW);
        assertThat(bench.nameEn()).isNotBlank();
        assertThat(week.stepsAverage()).hasValue(8500);
        assertThat(week.stepDays()).isEqualTo(2);
        assertThat(week.waistCm()).hasValue(99.0);
        assertThat(week.waistChangeCm()).hasValue(-1.0);
    }

    @Test
    @DisplayName("PROG-03b: the weight change is this week's average minus last week's")
    void prog03b() {
        threeWeeks(95.2, 95.1, 94.8);

        assertThat(app.showWeek.summary(user, WEEK).weightChangeKg()).hasValue(-0.3);
    }

    @Test
    @DisplayName("PROG-03a: a week that is not a finished week from the first entry on is refused")
    void prog03aRefused() {
        threeWeeks(95.2, 95.1, 94.8);

        assertThatThrownBy(() -> app.showWeek.summary(user, WEEK.plusDays(1))).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.showWeek.summary(user, WEEK.plusWeeks(1))).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.showWeek.summary(user, WEEK.minusWeeks(3))).isInstanceOf(InvalidInputException.class);
    }

    private static Workout workout(LocalDate date, Optional<SessionType> type, String exerciseId, SetResult set) {
        LoggedExercise exercise = new LoggedExercise(exerciseId, Optional.empty(), false, OptionalInt.empty(), List.of(set));
        return new Workout(UUID.randomUUID(), date, type, Instant.parse("2026-12-05T08:00:00Z"), false, false, List.of(exercise));
    }

    @Test
    @DisplayName("PROG-03e: the summary counts the days food was logged and the days on target")
    void prog03e() {
        threeWeeks(95.2, 95.1, 95.0);
        int target = app.showTargets.current(user).macros().restDay().kcal();
        for (int day = 0; day < 5; day++) {
            double kcal = day < 3 ? target : target / 2.0;
            app.foodEntries.save(user, new FoodEntry(UUID.randomUUID(), WEEK.plusDays(day), MealType.LUNCH, EntryKind.FOOD,
                    "chicken-breast", "Pileći file", "Chicken breast", 100, new Nutrients(kcal, 0, 0, 0, 0), true, false));
        }

        WeekSummaryView week = app.showWeek.summary(user, WEEK);

        assertThat(week.foodLoggedDays()).isEqualTo(5);
        assertThat(week.daysOnTarget()).isEqualTo(3);
    }

    @Test
    @DisplayName("DAY-8: a flat scale with food logged on 5 of 7 days is TOO_SLOW, on 4 days LOG_FOOD_FIRST")
    void day8() {
        threeWeeks(95.2, 95.1, 95.0);
        for (int day = 0; day < 4; day++) {
            app.foodEntries.save(user, new FoodEntry(UUID.randomUUID(), WEEK.plusDays(day), MealType.LUNCH, EntryKind.FOOD,
                    "chicken-breast", "Pileći file", "Chicken breast", 2000, new Nutrients(2400, 450, 52, 0, 0), true, false));
        }
        CheckInResult fourDays = checkIn().checkIn().result();
        app.foodEntries.save(user, new FoodEntry(UUID.randomUUID(), WEEK.plusDays(6), MealType.LUNCH, EntryKind.FOOD,
                "chicken-breast", "Pileći file", "Chicken breast", 2000, new Nutrients(2400, 450, 52, 0, 0), true, false));

        assertThat(fourDays).isEqualTo(CheckInResult.LOG_FOOD_FIRST);
        assertThat(checkIn().checkIn().result()).isEqualTo(CheckInResult.TOO_SLOW);
    }

    @Test
    @DisplayName("LOG-6: changing one value keeps the day's others; a day with no entry gets only that value")
    void log6() {
        app.logDay.save(user, new DayLog(TODAY, OptionalDouble.of(95), OptionalDouble.of(100), OptionalInt.of(5000), Sleep.of(7, 3)));

        DayLog changed = app.logDay.change(user, weight(TODAY, 94.46));
        DayLog yesterday = app.logDay.change(user, DayLog.emptyOn(TODAY.minusDays(1)).withSleep(Sleep.of(6.4, 2)));

        assertThat(changed).isEqualTo(new DayLog(TODAY, OptionalDouble.of(94.5), OptionalDouble.of(100), OptionalInt.of(5000),
                Sleep.of(7, 3)));
        assertThat(yesterday).isEqualTo(DayLog.emptyOn(TODAY.minusDays(1)).withSleep(Sleep.of(6.5, 2)));
        assertThat(app.dailyLogs.all(user)).containsExactly(yesterday, changed);
    }

    @Test
    @DisplayName("LOG-6, SLP-01d: a change that sends nothing or breaks a rule is refused and saves nothing")
    void log6Refused() {
        assertThatThrownBy(() -> app.logDay.change(user, DayLog.emptyOn(TODAY)))
                .isInstanceOfSatisfying(LogInvalidException.class,
                        e -> assertThat(e.problems()).containsExactly(LogProblem.nothingToSave()));
        assertThatThrownBy(() -> app.logDay.change(user, DayLog.emptyOn(TODAY).withSleep(Sleep.of(17, 3))))
                .isInstanceOfSatisfying(LogInvalidException.class,
                        e -> assertThat(e.problems()).containsExactly(LogProblem.outOfRange(LogField.SLEEP_HOURS)));
        assertThat(app.dailyLogs.all(user)).containsExactly(weight(TODAY, 95));
    }

    @Test
    @DisplayName("SLP-02c: the week summary has the average sleep, its quality and the nights")
    void slp02c() {
        app.dailyLogs.save(user, DayLog.emptyOn(WEEK).withSleep(Sleep.of(7.5, 4)));
        app.dailyLogs.save(user, DayLog.emptyOn(WEEK.plusDays(1)).withSleep(Sleep.of(6.5, 3)));

        WeekSummaryView week = app.showWeek.summary(user, WEEK);

        assertThat(week.sleep()).isEqualTo(new WeekSleep(OptionalDouble.of(7.0), OptionalDouble.of(3.5), 2));
    }
}
