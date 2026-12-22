package com.pftapp.adapters.anthropic;

import java.net.URI;

/**
 * How to reach Claude. Prices are US dollars per million tokens, used only for the cost in the log.
 *
 * @param apiKey blank turns AI food logging off (AIL-8's message is shown)
 */
public record AnthropicSettings(String apiKey, URI baseUrl, String model, String effort, double inputPriceUsd,
                                double outputPriceUsd) {

    boolean hasKey() {
        return apiKey != null && !apiKey.isBlank();
    }

    /** Leaves the key out, so it can't reach a log. */
    @Override
    public String toString() {
        return "AnthropicSettings[model=" + model + ", baseUrl=" + baseUrl + ", hasKey=" + hasKey() + "]";
    }
}
