package com.pftapp.adapters.persistence.scan;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.application.scan.CachedProduct;
import com.pftapp.application.scan.ProductFacts;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.LabelField;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class ProductCachePersistenceTest {

    private static final Barcode BARCODE = Barcode.parse("8600043003055").orElseThrow();
    private static final Instant FETCHED = Instant.parse("2026-12-12T20:00:00Z");
    private static final ProductFacts TORTILLA = new ProductFacts("Tortilja · Brand", Map.of(LabelField.KCAL, 250.0,
            LabelField.PROTEIN, 32.0, LabelField.SALT, 1.1), OptionalDouble.of(40), Set.of(Allergen.GLUTEN));

    private JdbcProductCache cache;

    @BeforeEach
    void emptyCache() {
        JdbcClient jdbc = TestDatabase.freshJdbcClient();
        jdbc.sql("TRUNCATE off_product_cache").update();
        cache = new JdbcProductCache(jdbc);
    }

    @Test
    @DisplayName("BAR-4, DAT-13: a found product is kept with its values and fetch time")
    void found() {
        cache.save(BARCODE, new CachedProduct(Optional.of(TORTILLA), FETCHED));

        assertThat(cache.find(BARCODE)).contains(new CachedProduct(Optional.of(TORTILLA), FETCHED));
    }

    @Test
    @DisplayName("BAR-4: 'not found' is kept too, and a newer answer replaces the old one")
    void notFoundThenFound() {
        cache.save(BARCODE, new CachedProduct(Optional.empty(), FETCHED));
        assertThat(cache.find(BARCODE)).contains(new CachedProduct(Optional.empty(), FETCHED));

        Instant later = FETCHED.plusSeconds(3600);
        cache.save(BARCODE, new CachedProduct(Optional.of(TORTILLA), later));

        assertThat(cache.find(BARCODE)).contains(new CachedProduct(Optional.of(TORTILLA), later));
    }

    @Test
    @DisplayName("BAR-4: an unknown barcode has no answer")
    void unknown() {
        assertThat(cache.find(BARCODE)).isEmpty();
    }

    @Test
    @DisplayName("BAR-3: a product without a serving or allergens reads back the same")
    void minimal() {
        ProductFacts plain = new ProductFacts("Ajvar", Map.of(), OptionalDouble.empty(), Set.of());
        cache.save(BARCODE, new CachedProduct(Optional.of(plain), FETCHED));

        assertThat(cache.find(BARCODE).orElseThrow().product()).contains(plain);
    }
}
