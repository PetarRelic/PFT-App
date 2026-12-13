package com.pftapp.app;

import com.pftapp.adapters.openfoodfacts.OpenFoodFactsProducts;
import com.pftapp.adapters.persistence.scan.JdbcProductCache;
import com.pftapp.adapters.rest.scan.ScanController;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.scan.LookUpBarcode;
import com.pftapp.application.scan.ParseLabel;
import com.pftapp.application.scan.ProductCache;
import com.pftapp.application.scan.ProductSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;
import java.time.Duration;

/** Wires barcode lookup and label parsing (milestone 12, docs/specs/food-scanning.md). */
@Configuration(proxyBeanMethods = false)
class ScanConfiguration {

    /** BAR-3: a lookup waits at most 5 s for Open Food Facts. */
    private static final Duration OFF_TIMEOUT = Duration.ofSeconds(5);

    @Bean
    ProductCache productCache(JdbcClient jdbc) {
        return new JdbcProductCache(jdbc);
    }

    @Bean
    ProductSource productSource(OpenFoodFactsProperties properties, Clock clock) {
        return new OpenFoodFactsProducts(properties.baseUrl(), properties.userAgent(), OFF_TIMEOUT, clock);
    }

    @Bean
    LookUpBarcode lookUpBarcode(UserAccounts accounts, MyFoodStore myFoods, ProductCache cache, ProductSource source,
                                Clock clock) {
        return new LookUpBarcode(accounts, myFoods, cache, source, clock);
    }

    @Bean
    ParseLabel parseLabel() {
        return new ParseLabel();
    }

    @Bean
    ScanController scanController(LookUpBarcode lookUpBarcode, ParseLabel parseLabel) {
        return new ScanController(lookUpBarcode, parseLabel);
    }
}
