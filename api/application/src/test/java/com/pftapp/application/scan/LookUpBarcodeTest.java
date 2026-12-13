package com.pftapp.application.scan;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyFoodRequest;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.application.testing.TestUsers;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.LabelField;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LookUpBarcodeTest {

    private static final String BARCODE = "8600043003055";
    private static final ProductFacts FULL = new ProductFacts("Tortilja Brand", Map.of(LabelField.KCAL, 250.0,
            LabelField.PROTEIN, 32.0, LabelField.FAT, 12.0, LabelField.CARBS, 3.2), OptionalDouble.of(40), Set.of(Allergen.GLUTEN));

    private final TestApplication app = new TestApplication();
    private final UserId user = TestUsers.onboarded(app, "petar@mail.com");

    @Test
    @DisplayName("BAR-2: a barcode I already have opens my food, without asking OFF")
    void mine() {
        MyFood mine = app.myFoods.add(user, new MyFoodRequest("Tortilja", new MyFoodNutrients(250, 32, 12, 3.2,
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty()),
                OptionalDouble.empty(), Optional.of(BARCODE), FoodCategory.GRAINS, Set.of(), MyFoodSource.SCAN, false));

        assertThat(app.lookUpBarcode.lookUp(user, BARCODE)).isEqualTo(new BarcodeLookup.Mine(mine));
        assertThat(app.productSource.calls()).isZero();
    }

    @Test
    @DisplayName("BAR-2, BAR-3: otherwise OFF's product, with nothing missing when it has the four main values")
    void fromOff() {
        app.productSource.knows(BARCODE, FULL);

        BarcodeLookup found = app.lookUpBarcode.lookUp(user, BARCODE);

        assertThat(found).isEqualTo(new BarcodeLookup.FromOpenFoodFacts(FULL));
        assertThat(FULL.missing()).isEmpty();
    }

    @Test
    @DisplayName("BAR-3: missing kcal, protein, fat or carbs are named")
    void missing() {
        ProductFacts partial = new ProductFacts("Ajvar", Map.of(LabelField.KCAL, 120.0), OptionalDouble.empty(), Set.of());

        assertThat(partial.missing()).containsExactlyInAnyOrder(LabelField.PROTEIN, LabelField.FAT, LabelField.CARBS);
    }

    @Test
    @DisplayName("BAR-2: neither mine nor in OFF is not found")
    void notFound() {
        assertThat(app.lookUpBarcode.lookUp(user, BARCODE)).isEqualTo(new BarcodeLookup.NotFound());
    }

    @Test
    @DisplayName("BAR-4: a found product is asked from OFF once in 30 days")
    void cacheFound() {
        app.productSource.knows(BARCODE, FULL);
        app.lookUpBarcode.lookUp(user, BARCODE);

        app.clock.advance(Duration.ofDays(29));
        app.lookUpBarcode.lookUp(user, BARCODE);
        assertThat(app.productSource.calls()).isEqualTo(1);

        app.clock.advance(Duration.ofDays(1));
        app.lookUpBarcode.lookUp(user, BARCODE);
        assertThat(app.productSource.calls()).isEqualTo(2);
    }

    @Test
    @DisplayName("BAR-4: 'not found' is asked again after 7 days, and then found")
    void cacheNotFound() {
        app.lookUpBarcode.lookUp(user, BARCODE);
        app.productSource.knows(BARCODE, FULL);

        app.clock.advance(Duration.ofDays(6));
        assertThat(app.lookUpBarcode.lookUp(user, BARCODE)).isEqualTo(new BarcodeLookup.NotFound());

        app.clock.advance(Duration.ofDays(1));
        assertThat(app.lookUpBarcode.lookUp(user, BARCODE)).isEqualTo(new BarcodeLookup.FromOpenFoodFacts(FULL));
    }

    @Test
    @DisplayName("BAR-4: when OFF is unavailable nothing is cached and the user is told to try again")
    void unavailable() {
        app.productSource.failing(true);

        assertThatThrownBy(() -> app.lookUpBarcode.lookUp(user, BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(app.productCache.find(Barcode.parse(BARCODE).orElseThrow())).isEmpty();
    }

    @Test
    @DisplayName("UFD-1a: a bad barcode is refused before anything is asked")
    void invalid() {
        assertThatThrownBy(() -> app.lookUpBarcode.lookUp(user, "123")).isInstanceOf(InvalidInputException.class);
        assertThat(app.productSource.calls()).isZero();
    }
}
