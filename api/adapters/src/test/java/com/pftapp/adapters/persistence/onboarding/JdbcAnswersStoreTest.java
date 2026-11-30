package com.pftapp.adapters.persistence.onboarding;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.HealthChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.HealthCondition;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class JdbcAnswersStoreTest {

    private JdbcAnswersStore store;
    private UserId user;

    @BeforeEach
    void createUser() {
        var jdbc = TestDatabase.freshJdbcClient();
        store = new JdbcAnswersStore(jdbc);
        user = new JdbcUserAccounts(jdbc).create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
    }

    @Test
    @DisplayName("PRF-00a: a user with no answers gets empty answers")
    void emptyAnswers() {
        assertThat(store.load(user)).isEqualTo(Answers.empty());
    }

    @Test
    @DisplayName("PRF-00c: a partly answered questionnaire is kept as it was")
    void partialAnswers() {
        Answers partial = Answers.empty()
                .withBody(new BodyData(Sex.FEMALE, LocalDate.of(1998, 3, 2), 165.5, 70.2, ActivityLevel.LIGHT))
                .withGoal(new GoalChoice(62.5, Pace.HALF_PERCENT));

        store.save(user, partial);

        assertThat(store.load(user)).isEqualTo(partial);
    }

    @Test
    @DisplayName("PRF-00f, PRF-05: every answer and the plan date survive a save and a load, also when changed")
    void allAnswers() {
        Answers all = Answers.empty()
                .withBody(new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE))
                .withGoal(new GoalChoice(85, Pace.THREE_QUARTERS_PERCENT))
                .withTraining(new TrainingChoice(4, 75, Experience.INTERMEDIATE, EnumSet.of(Equipment.BARBELL, Equipment.BENCH)))
                .withFood(new FoodChoice(DietType.OMNIVORE, Set.of(Allergen.LACTOSE, Allergen.NUTS),
                        Set.of(FoodGroup.FISH, FoodGroup.OFFAL), 5, CarbStyle.LOW_CARB))
                .withHealth(new HealthChoice(Set.of(HealthCondition.KIDNEY_DISEASE), 1, Instant.parse("2026-12-01T08:00:00Z")))
                .completedOn(LocalDate.of(2026, 12, 1));
        store.save(user, Answers.empty().withBody(all.body().orElseThrow()));

        store.save(user, all);

        assertThat(store.load(user)).isEqualTo(all);
    }

    @Test
    @DisplayName("GYM-01g, DAT-8: the plan start survives a profile edit that moves the plan date")
    void planStart() {
        Answers edited = Answers.empty()
                .withBody(new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE))
                .completedOn(LocalDate.of(2026, 12, 1))
                .completedOn(LocalDate.of(2026, 12, 22));

        store.save(user, edited);

        Answers loaded = store.load(user);
        assertThat(loaded.planDate()).contains(LocalDate.of(2026, 12, 22));
        assertThat(loaded.planStart()).contains(LocalDate.of(2026, 12, 1));
    }

    @Test
    @DisplayName("PRF-03b, PRF-04b: empty sets stay empty")
    void emptySets() {
        Answers answers = Answers.empty()
                .withBody(new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE))
                .withGoal(new GoalChoice(85, Pace.ONE_PERCENT))
                .withTraining(new TrainingChoice(3, 60, Experience.BEGINNER, Set.of()))
                .withFood(new FoodChoice(DietType.VEGETARIAN, Set.of(), Set.of(), 3, CarbStyle.BALANCED));

        store.save(user, answers);

        assertThat(store.load(user)).isEqualTo(answers);
    }

    @Test
    @DisplayName("PRF-04e, PRF-04f, DAT-9: disliked foods and exceptions survive a save and a load")
    void dislikedFoods() {
        Answers answers = Answers.empty()
                .withBody(new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE))
                .withFood(new FoodChoice(DietType.OMNIVORE, Set.of(), Set.of(FoodGroup.FISH), 4, CarbStyle.LOW_CARB,
                        Set.of("chicken-liver", "beetroot"), Set.of("tuna-water")));

        store.save(user, answers);

        assertThat(store.load(user)).isEqualTo(answers);
    }
}
