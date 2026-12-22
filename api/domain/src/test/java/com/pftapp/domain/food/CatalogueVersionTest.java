package com.pftapp.domain.food;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CatalogueVersionTest {

    private static final String HEADER = "id;name_sr;name_en;group;kcal;protein;fat;carbs;fiber;allergens;unit;source\n";
    private static final String EGG = "egg;Jaje;Egg;EGGS;143;12.6;9.5;0.7;0;EGGS;;usda:1\n";

    @Test
    @DisplayName("CCH-1, CCH-6: the same catalogue has the same version, a changed one a new version")
    void version() {
        String version = FoodCatalogue.parse(HEADER + EGG).version();

        assertThat(FoodCatalogue.parse(HEADER + EGG).version()).isEqualTo(version);
        assertThat(FoodCatalogue.parse(HEADER + EGG.replace("143", "144")).version()).isNotEqualTo(version);
    }
}
