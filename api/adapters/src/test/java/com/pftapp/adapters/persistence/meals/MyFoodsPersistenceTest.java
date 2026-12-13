package com.pftapp.adapters.persistence.meals;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MyFoodsPersistenceTest {

    private static final Optional<Barcode> BARCODE = Barcode.parse("8600043003055");
    private static final MyFood TORTILLA = new MyFood("f1", "Proteinska tortilja", new MyFoodNutrients(250, 32, 12, 3.2,
            OptionalDouble.empty(), OptionalDouble.of(3.2), OptionalDouble.of(7.5), OptionalDouble.of(1.1)),
            OptionalDouble.of(40), BARCODE, FoodCategory.GRAINS, Set.of(Allergen.GLUTEN, Allergen.EGGS), MyFoodSource.SCAN);
    private static final MyFood AJVAR = new MyFood("f2", "Ajvar", new MyFoodNutrients(90, 1.5, 6, 6,
            OptionalDouble.of(2), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty()),
            OptionalDouble.empty(), Optional.empty(), FoodCategory.SWEETS_SAUCES, Set.of(), MyFoodSource.MANUAL);

    private JdbcClient jdbc;
    private JdbcMyFoods foods;
    private UserId user;
    private UserId other;

    @BeforeEach
    void createUsers() {
        jdbc = TestDatabase.freshJdbcClient();
        JdbcUserAccounts accounts = new JdbcUserAccounts(jdbc);
        user = accounts.create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
        other = accounts.create(new EmailAddress("ana@mail.com"), "hash", Instant.now()).id();
        foods = new JdbcMyFoods(jdbc);
    }

    @Test
    @DisplayName("UFD-1, DAT-13: a my food is saved and read back with every field, unknown values staying unknown")
    void roundTrip() {
        foods.save(user, TORTILLA);
        foods.save(user, AJVAR);

        assertThat(foods.find(user, "f1")).contains(TORTILLA);
        assertThat(foods.all(user)).containsExactly(TORTILLA, AJVAR);
        assertThat(foods.count(user)).isEqualTo(2);
        assertThat(foods.findByBarcode(user, BARCODE.orElseThrow())).contains(TORTILLA);
    }

    @Test
    @DisplayName("UFD-4: saving the same id replaces the food")
    void replace() {
        foods.save(user, TORTILLA);
        MyFood renamed = new MyFood("f1", "Tortilja", TORTILLA.per100g(), OptionalDouble.empty(), Optional.empty(),
                FoodCategory.OTHER, Set.of(), MyFoodSource.MANUAL);

        foods.save(user, renamed);

        assertThat(foods.all(user)).containsExactly(renamed);
        assertThat(foods.findByBarcode(user, BARCODE.orElseThrow())).isEmpty();
    }

    @Test
    @DisplayName("UFD-6: foods are kept per user; the same barcode may belong to two users")
    void perUser() {
        foods.save(user, TORTILLA);
        foods.save(other, TORTILLA);
        foods.delete(other, "f1");

        assertThat(foods.find(user, "f1")).contains(TORTILLA);
        assertThat(foods.all(other)).isEmpty();
    }

    @Test
    @DisplayName("UFD-5: the database refuses a second food with the same barcode for one user")
    void uniqueBarcode() {
        foods.save(user, TORTILLA);
        MyFood copy = new MyFood("f3", "Kopija", TORTILLA.per100g(), OptionalDouble.empty(), BARCODE,
                FoodCategory.OTHER, Set.of(), MyFoodSource.MANUAL);

        assertThatThrownBy(() -> foods.save(user, copy)).isInstanceOf(DuplicateKeyException.class);
    }

    @Test
    @DisplayName("UFD-6: deleting the account deletes its foods")
    void deletedWithAccount() {
        foods.save(user, TORTILLA);

        jdbc.sql("DELETE FROM user_account WHERE id = ?").param(user.value()).update();

        assertThat(jdbc.sql("SELECT count(*) FROM user_food").query(Integer.class).single()).isZero();
    }
}
