package com.pftapp.app;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;

/**
 * @param baseUrl   Open Food Facts' address (BAR-3), from OFF_BASE_URL; the end-to-end tests point it at a stub
 * @param userAgent the User-Agent sent with every call (BAR-5, plan decision 8), from OFF_USER_AGENT
 */
@ConfigurationProperties("pft.open-food-facts")
record OpenFoodFactsProperties(URI baseUrl, String userAgent) {
}
