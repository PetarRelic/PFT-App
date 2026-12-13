package com.pftapp.adapters.openfoodfacts;

import com.pftapp.application.scan.ProductFacts;
import com.pftapp.application.scan.ProductLookupUnavailableException;
import com.pftapp.application.scan.ProductSource;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.ProductLookupLimit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Optional;

/**
 * Open Food Facts' read API (BAR-3): only the barcode is sent, with our User-Agent (BAR-5). At most 10 calls a
 * minute for all users (BAR-4), counted in memory for the one API instance. Failures are logged (BAR-8).
 */
public class OpenFoodFactsProducts implements ProductSource {

    private static final Logger LOG = LoggerFactory.getLogger(OpenFoodFactsProducts.class);
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final String FIELDS = "product_name,product_name_sr,brands,quantity,serving_size,allergens_tags,nutriments";
    private static final int NOT_FOUND = 404;
    private static final int OK = 200;
    private static final int MAX_MESSAGE_LENGTH = 200;

    private final URI baseUrl;
    private final String userAgent;
    private final Duration timeout;
    private final Clock clock;
    private final HttpClient http;
    private final ProductLookupLimit limit = new ProductLookupLimit();
    private final Deque<Instant> calls = new ArrayDeque<>();

    public OpenFoodFactsProducts(URI baseUrl, String userAgent, Duration timeout, Clock clock) {
        this.baseUrl = baseUrl;
        this.userAgent = userAgent;
        this.timeout = timeout;
        this.clock = clock;
        this.http = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    @Override
    public Optional<ProductFacts> fetch(Barcode barcode) {
        takeCallOrRefuse();
        HttpResponse<String> response = send(barcode);
        if (response.statusCode() == NOT_FOUND) {
            return Optional.empty();
        }
        if (response.statusCode() != OK) {
            LOG.warn("Open Food Facts answered {} for barcode {}: {}", response.statusCode(), barcode.value(),
                    shortened(response.body()));
            throw new ProductLookupUnavailableException("Open Food Facts answered " + response.statusCode());
        }
        JsonNode answer = JSON.readTree(response.body());
        JsonNode product = answer.path("product");
        return answer.path("status").asInt(0) == 1 && product.isObject()
                ? Optional.of(OpenFoodFactsProduct.facts(product))
                : Optional.empty();
    }

    /** BAR-4: our own limit, below OFF's 15 product reads a minute. */
    private void takeCallOrRefuse() {
        Instant now = clock.instant();
        synchronized (calls) {
            while (!calls.isEmpty() && !calls.peekFirst().isAfter(now.minus(ProductLookupLimit.WINDOW))) {
                calls.removeFirst();
            }
            List<Instant> recent = List.copyOf(calls);
            if (!limit.allows(recent, now)) {
                LOG.info("Open Food Facts call held back by our limit: {} calls in the last minute",
                        limit.countInWindow(recent, now));
                throw new ProductLookupUnavailableException("Our Open Food Facts limit was reached");
            }
            calls.addLast(now);
        }
    }

    private HttpResponse<String> send(Barcode barcode) {
        HttpRequest request = HttpRequest.newBuilder(baseUrl.resolve("/api/v2/product/" + barcode.value() + "?fields=" + FIELDS))
                .header("User-Agent", userAgent)
                .header("Accept", "application/json")
                .timeout(timeout)
                .GET()
                .build();
        try {
            return http.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (HttpTimeoutException e) {
            LOG.warn("Open Food Facts timed out for barcode {}", barcode.value());
            throw new ProductLookupUnavailableException("Open Food Facts timed out");
        } catch (IOException e) {
            LOG.warn("Open Food Facts could not be reached for barcode {}: {}", barcode.value(), e.getClass().getSimpleName());
            throw new ProductLookupUnavailableException("Open Food Facts could not be reached");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ProductLookupUnavailableException("Interrupted");
        }
    }

    private static String shortened(String message) {
        String oneLine = message.replaceAll("\\s+", " ").strip();
        return oneLine.length() <= MAX_MESSAGE_LENGTH ? oneLine : oneLine.substring(0, MAX_MESSAGE_LENGTH);
    }
}
