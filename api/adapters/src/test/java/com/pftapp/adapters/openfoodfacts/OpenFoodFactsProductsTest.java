package com.pftapp.adapters.openfoodfacts;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.pftapp.application.scan.ProductFacts;
import com.pftapp.application.scan.ProductLookupUnavailableException;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.LabelField;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OpenFoodFactsProductsTest {

    private static final Barcode BARCODE = Barcode.parse("8600043003055").orElseThrow();
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-12T20:00:00Z"), ZoneOffset.UTC);

    private HttpServer server;
    private final AtomicReference<String> body = new AtomicReference<>("{}");
    private final AtomicReference<Integer> status = new AtomicReference<>(200);
    private final AtomicReference<Duration> delay = new AtomicReference<>(Duration.ZERO);
    private final List<String> paths = new ArrayList<>();
    private final List<String> userAgents = new ArrayList<>();
    private final ListAppender<ILoggingEvent> logs = new ListAppender<>();
    private OpenFoodFactsProducts products;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            paths.add(exchange.getRequestURI().toString());
            userAgents.add(exchange.getRequestHeaders().getFirst("User-Agent"));
            sleep(delay.get());
            byte[] bytes = body.get().getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status.get(), bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        products = new OpenFoodFactsProducts(URI.create("http://127.0.0.1:" + server.getAddress().getPort()),
                "PFTApp/1.1", Duration.ofMillis(500), CLOCK);
        logs.start();
        ((Logger) LoggerFactory.getLogger(OpenFoodFactsProducts.class)).addAppender(logs);
    }

    @AfterEach
    void stop() {
        server.stop(0);
        ((Logger) LoggerFactory.getLogger(OpenFoodFactsProducts.class)).detachAppender(logs);
    }

    private static void sleep(Duration duration) {
        try {
            Thread.sleep(duration);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private void answers(int code, String json) {
        status.set(code);
        body.set(json);
    }

    private List<String> logLines(Level level) {
        return logs.list.stream().filter(event -> event.getLevel() == level).map(ILoggingEvent::getFormattedMessage).toList();
    }

    @Test
    @DisplayName("BAR-3: the product's name, brand, per-100 g values, serving and allergens are kept")
    void found() {
        answers(200, """
                {"status":1,"product":{"product_name":"Protein tortilla","product_name_sr":"Proteinska tortilja",
                 "brands":"Klas, Other","quantity":"320 g","serving_size":"40 g",
                 "allergens_tags":["en:gluten","en:milk","en:sesame-seeds","en:celery"],
                 "nutriments":{"energy-kcal_100g":250,"proteins_100g":"32","fat_100g":12,"carbohydrates_100g":3.2,
                  "fiber_100g":0.8,"sugars_100g":3.2,"saturated-fat_100g":7.5,"salt_100g":1.1,"sodium_100g":0.44}}}""");

        Optional<ProductFacts> product = products.fetch(BARCODE);

        assertThat(product).contains(new ProductFacts("Proteinska tortilja (Klas)", Map.of(LabelField.KCAL, 250.0,
                LabelField.PROTEIN, 32.0, LabelField.FAT, 12.0, LabelField.CARBS, 3.2, LabelField.FIBER, 0.8,
                LabelField.SUGARS, 3.2, LabelField.SATURATED_FAT, 7.5, LabelField.SALT, 1.1),
                java.util.OptionalDouble.of(40), java.util.Set.of(Allergen.GLUTEN, Allergen.LACTOSE, Allergen.SESAME)));
    }

    @Test
    @DisplayName("BAR-3: with kJ only, kcal = kJ ÷ 4.184; missing values stay missing")
    void kilojoules() {
        answers(200, """
                {"status":1,"product":{"product_name":"Ajvar","nutriments":{"energy-kj_100g":837,"fat_100g":6}}}""");

        ProductFacts product = products.fetch(BARCODE).orElseThrow();

        assertThat(product.name()).isEqualTo("Ajvar");
        assertThat(product.per100g()).isEqualTo(Map.of(LabelField.KCAL, 200.0, LabelField.FAT, 6.0));
        assertThat(product.missing()).containsExactlyInAnyOrder(LabelField.PROTEIN, LabelField.CARBS);
    }

    @Test
    @DisplayName("BAR-3: a product OFF does not know is not found")
    void notFound() {
        answers(404, """
                {"status":0,"status_verbose":"product not found","code":"8600043003055"}""");

        assertThat(products.fetch(BARCODE)).isEmpty();
        assertThat(logs.list).isEmpty();
    }

    @Test
    @DisplayName("BAR-3, BAR-5: only the barcode is asked for, with the fields we keep and our User-Agent")
    void request() {
        answers(200, "{\"status\":0}");

        products.fetch(BARCODE);

        assertThat(paths).singleElement().asString()
                .startsWith("/api/v2/product/8600043003055?fields=")
                .contains("product_name", "nutriments", "allergens_tags", "serving_size");
        assertThat(userAgents).containsExactly("PFTApp/1.1");
    }

    @Test
    @DisplayName("BAR-8: an OFF error answer is a WARN with the status, the barcode and OFF's message")
    void errorAnswer() {
        answers(429, "Too many requests " + "x".repeat(300));

        assertThatThrownBy(() -> products.fetch(BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(logLines(Level.WARN)).singleElement().asString()
                .contains("429", "8600043003055", "Too many requests")
                .hasSizeLessThan(320);
    }

    @Test
    @DisplayName("BAR-8: a timeout is a WARN with the barcode")
    void timeout() {
        delay.set(Duration.ofSeconds(2));

        assertThatThrownBy(() -> products.fetch(BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(logLines(Level.WARN)).singleElement().asString().contains("timed out", "8600043003055");
    }

    @Test
    @DisplayName("BAR-8: no connection is a WARN with the barcode")
    void noConnection() {
        server.stop(0);

        assertThatThrownBy(() -> products.fetch(BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(logLines(Level.WARN)).singleElement().asString().contains("could not be reached", "8600043003055");
    }

    @Test
    @DisplayName("BAR-4, BAR-8: the 11th call in a minute is held back with an INFO line and the count")
    void ourLimit() {
        answers(200, "{\"status\":0}");
        for (int i = 0; i < 10; i++) {
            products.fetch(BARCODE);
        }

        assertThatThrownBy(() -> products.fetch(BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(paths).hasSize(10);
        assertThat(logLines(Level.INFO)).singleElement().asString().contains("10");
    }

    @Test
    @DisplayName("BAR-8: no user data in the log lines")
    void noUserData() {
        answers(503, "busy");

        assertThatThrownBy(() -> products.fetch(BARCODE)).isInstanceOf(ProductLookupUnavailableException.class);
        assertThat(logs.list).allSatisfy(event -> assertThat(event.getFormattedMessage()).doesNotContain("@", "user"));
    }
}
