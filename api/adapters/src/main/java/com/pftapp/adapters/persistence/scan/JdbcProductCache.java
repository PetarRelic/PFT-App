package com.pftapp.adapters.persistence.scan;

import com.pftapp.application.scan.CachedProduct;
import com.pftapp.application.scan.ProductCache;
import com.pftapp.application.scan.ProductFacts;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.LabelField;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

/** Open Food Facts answers shared by all users (BAR-4, DAT-13). "Not found" is a row without a product. */
public class JdbcProductCache implements ProductCache {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private record ProductRow(String name, Map<LabelField, Double> per100g, Double servingG, Set<Allergen> allergens) {

        static ProductRow from(ProductFacts product) {
            Double serving = product.servingG().isPresent() ? product.servingG().getAsDouble() : null;
            return new ProductRow(product.name(), product.per100g(), serving, product.allergens());
        }

        ProductFacts toFacts() {
            OptionalDouble serving = servingG == null ? OptionalDouble.empty() : OptionalDouble.of(servingG);
            return new ProductFacts(name, per100g, serving, allergens);
        }
    }

    private final JdbcClient jdbc;

    public JdbcProductCache(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<CachedProduct> find(Barcode barcode) {
        return jdbc.sql("SELECT product, fetched_at FROM off_product_cache WHERE barcode = ?")
                .param(barcode.value())
                .query((rs, row) -> new CachedProduct(
                        Optional.ofNullable(rs.getString("product")).map(JdbcProductCache::read),
                        rs.getTimestamp("fetched_at").toInstant()))
                .optional();
    }

    @Override
    public void save(Barcode barcode, CachedProduct answer) {
        jdbc.sql("""
                        INSERT INTO off_product_cache (barcode, product, fetched_at) VALUES (?, CAST(? AS JSONB), ?)
                        ON CONFLICT (barcode) DO UPDATE SET product = EXCLUDED.product, fetched_at = EXCLUDED.fetched_at
                        """)
                .params(barcode.value(), answer.product().map(ProductRow::from).map(JSON::writeValueAsString).orElse(null),
                        Timestamp.from(answer.fetchedAt()))
                .update();
    }

    private static ProductFacts read(String json) {
        return JSON.readValue(json, ProductRow.class).toFacts();
    }
}
