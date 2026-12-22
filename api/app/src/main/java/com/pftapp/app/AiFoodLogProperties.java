package com.pftapp.app;

import com.pftapp.adapters.anthropic.AnthropicSettings;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;

/**
 * @param apiKey         the Anthropic key, from ANTHROPIC_API_KEY; blank turns the feature off
 * @param baseUrl        Anthropic's address, from PFT_ANTHROPIC_BASE_URL; the end-to-end tests point it at a stub
 * @param model          from AI_FOOD_LOG_MODEL
 * @param effort         how much the model thinks, from AI_FOOD_LOG_EFFORT
 * @param inputPriceUsd  US dollars per million input tokens, for the cost in the log
 * @param outputPriceUsd US dollars per million output tokens, for the cost in the log
 */
@ConfigurationProperties("pft.ai-food-log")
record AiFoodLogProperties(String apiKey, URI baseUrl, String model, String effort, double inputPriceUsd,
                           double outputPriceUsd) {

    AnthropicSettings toSettings() {
        return new AnthropicSettings(apiKey, baseUrl, model, effort, inputPriceUsd, outputPriceUsd);
    }

    /** Leaves the key out, so it can't reach a log. */
    @Override
    public String toString() {
        return toSettings().toString();
    }
}
