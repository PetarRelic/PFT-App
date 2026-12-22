package com.pftapp.application.foodlog;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.FoodEnergyMismatchException;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.MealInvalidException;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.application.testing.TestUsers;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.foodlog.AmountSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static com.pftapp.application.foodlog.ScriptedFoods.BREAD;
import static com.pftapp.application.foodlog.ScriptedFoods.EGGS;
import static com.pftapp.application.foodlog.ScriptedFoods.ODD_YOGURT;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** No entitlement is granted here: confirming asks no AI (ENT-5). */
class ConfirmDraftTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);

    private final TestApplication app = new TestApplication();
    private final UserId user = TestUsers.onboarded(app, "petar@mail.com");

    private List<FoodEntry> confirm(LocalDate date, ConfirmedRow... rows) {
        return app.confirmDraft.confirm(user, new DraftConfirmation(
                new DraftRequest("2 jaja i parce hleba", MealType.BREAKFAST, date, AppLanguage.SR), List.of(rows)));
    }

    @Test
    @DisplayName("AIL-4, AIL-11: each estimate is saved as a my food and each row is logged as eaten")
    void confirm() {
        List<FoodEntry> entries = confirm(TODAY, new ConfirmedRow.Estimate(EGGS, false), new ConfirmedRow.Estimate(BREAD, false));

        List<MyFood> mine = app.myFoodStore.all(user);
        assertThat(mine).extracting(MyFood::name).containsExactly("jaja", "beli hleb");
        assertThat(mine).extracting(MyFood::source).containsOnly(MyFoodSource.AI_ESTIMATE);
        assertThat(mine.getFirst().allergens()).isEqualTo(EGGS.allergens());
        assertThat(entries).extracting(FoodEntry::refId).containsExactly(mine.get(0).foodId(), mine.get(1).foodId());
        assertThat(entries).extracting(FoodEntry::amount).containsExactly(100.0, 30.0);
        assertThat(entries).allMatch(FoodEntry::eaten);
        assertThat(entries.getFirst().nutrients().kcal()).isEqualTo(143);
        assertThat(app.foodEntries.between(user, TODAY, TODAY)).hasSize(2);
    }

    @Test
    @DisplayName("AIL-3, AIL-11: a swapped row logs the picked food and saves no my food")
    void swapped() {
        List<FoodEntry> entries = confirm(TODAY, new ConfirmedRow.Known("egg", 50, AmountSource.STATED));

        assertThat(entries).extracting(FoodEntry::refId).containsExactly("egg");
        assertThat(app.myFoodStore.all(user)).isEmpty();
    }

    @Test
    @DisplayName("AIL-11: the same estimate twice in one draft is one my food")
    void sameEstimateTwice() {
        List<FoodEntry> entries = confirm(TODAY, new ConfirmedRow.Estimate(EGGS, false), new ConfirmedRow.Estimate(EGGS, false));

        assertThat(entries).hasSize(2);
        assertThat(app.myFoodStore.all(user)).hasSize(1);
    }

    @Test
    @DisplayName("DAY-3: rows for a future day are planned, not eaten")
    void future() {
        assertThat(confirm(TODAY.plusDays(1), new ConfirmedRow.Estimate(EGGS, false))).noneMatch(FoodEntry::eaten);
    }

    @Test
    @DisplayName("AIL-3: edited values that don't add up need the user's tick (UFD-2a)")
    void oddValues() {
        assertThatThrownBy(() -> confirm(TODAY, new ConfirmedRow.Estimate(ODD_YOGURT, false)))
                .isInstanceOf(FoodEnergyMismatchException.class);
        assertThat(confirm(TODAY, new ConfirmedRow.Estimate(ODD_YOGURT, true))).hasSize(1);
    }

    @Test
    @DisplayName("NFR-04, AIL-5: an unknown or someone else's food, wrong grams and no rows are refused; nothing is cached")
    void refused() {
        UserId friend = TestUsers.onboarded(app, "friend@mail.com");
        app.confirmDraft.confirm(friend, new DraftConfirmation(
                new DraftRequest("jaja", MealType.LUNCH, TODAY, AppLanguage.SR), List.of(new ConfirmedRow.Estimate(EGGS, false))));
        String friendsFood = app.myFoodStore.all(friend).getFirst().foodId();
        int cached = app.draftCache.size();

        assertThatThrownBy(() -> confirm(TODAY, new ConfirmedRow.Known(friendsFood, 50, AmountSource.STATED)))
                .isInstanceOf(MealInvalidException.class);
        assertThatThrownBy(() -> confirm(TODAY, new ConfirmedRow.Known("egg", 2001, AmountSource.STATED)))
                .isInstanceOf(MealInvalidException.class);
        assertThatThrownBy(() -> confirm(TODAY)).isInstanceOf(InvalidInputException.class);
        assertThat(app.draftCache.size()).isEqualTo(cached);
    }
}
