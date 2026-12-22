package com.pftapp.adapters.anthropic;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.core.RequestOptions;
import com.anthropic.errors.AnthropicException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.models.messages.CacheControlEphemeral;
import com.anthropic.models.messages.JsonOutputFormat;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.TextBlock;
import com.anthropic.models.messages.TextBlockParam;
import com.anthropic.models.messages.Usage;
import com.pftapp.application.foodlog.AiUnavailableException;
import com.pftapp.application.foodlog.AiUsage;
import com.pftapp.application.foodlog.MealInterpretation;
import com.pftapp.application.foodlog.MealQuestion;
import com.pftapp.application.foodlog.MealTextInterpreter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;

import java.time.Duration;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Claude through the official Anthropic SDK: one call per question, no tools, the answer held to a JSON schema.
 * Only the meal text is sent. Failures are logged by status or type, never with the text or the service's message.
 */
public class AnthropicMealTextInterpreter implements MealTextInterpreter {

    private static final Logger LOG = LoggerFactory.getLogger(AnthropicMealTextInterpreter.class);
    private static final long MAX_OUTPUT_TOKENS = 4000;
    private static final double TOKENS_PER_PRICE = 1_000_000;
    private static final double CACHE_WRITE_PRICE = 1.25;
    private static final double CACHE_READ_PRICE = 0.1;

    private final AnthropicSettings settings;
    private final AnthropicClient client;

    public AnthropicMealTextInterpreter(AnthropicSettings settings) {
        this.settings = settings;
        this.client = settings.hasKey() ? client(settings) : null;
    }

    /**
     * The use case decides about retries (AIL-13), so the SDK makes none. Meals are minutes or hours apart, so no idle
     * connection is kept: the service may have closed it since, and the next meal would fail.
     */
    private static AnthropicClient client(AnthropicSettings settings) {
        return AnthropicOkHttpClient.builder()
                .apiKey(settings.apiKey().strip())
                .baseUrl(settings.baseUrl().toString())
                .maxRetries(0)
                .maxIdleConnections(0)
                .keepAliveDuration(Duration.ofSeconds(1))
                .build();
    }

    @Override
    public MealInterpretation interpret(MealQuestion question, Duration timeLimit) {
        if (client == null) {
            throw unavailable("no API key is set", AiUsage.NONE);
        }
        Message answer = ask(question, timeLimit);
        AiUsage usage = usage(answer.usage());
        StopReason stopReason = answer.stopReason().orElse(null);
        if (StopReason.REFUSAL.equals(stopReason)) {
            return new MealInterpretation(List.of(), usage);
        }
        if (!StopReason.END_TURN.equals(stopReason)) {
            throw unavailable("the answer stopped with " + stopReason, usage);
        }
        try {
            return new MealInterpretation(MealAnswer.foods(text(answer)), usage);
        } catch (JacksonException e) {
            throw unavailable("the answer is not in the agreed format", usage);
        }
    }

    @Override
    public String promptVersion() {
        return MealPrompt.VERSION;
    }

    @Override
    public String model() {
        return settings.model();
    }

    private Message ask(MealQuestion question, Duration timeLimit) {
        try {
            return client.messages().create(request(question), RequestOptions.builder().timeout(timeLimit).build());
        } catch (AnthropicServiceException e) {
            throw unavailable("HTTP " + e.statusCode(), AiUsage.NONE);
        } catch (AnthropicException e) {
            throw unavailable(e.getClass().getSimpleName(), AiUsage.NONE);
        }
    }

    private MessageCreateParams request(MealQuestion question) {
        return MessageCreateParams.builder()
                .model(settings.model())
                .maxTokens(MAX_OUTPUT_TOKENS)
                .systemOfTextBlockParams(List.of(TextBlockParam.builder()
                        .text(MealPrompt.SYSTEM)
                        .cacheControl(CacheControlEphemeral.builder().build())
                        .build()))
                .outputConfig(OutputConfig.builder()
                        .effort(OutputConfig.Effort.of(settings.effort()))
                        .format(JsonOutputFormat.builder().schema(schema()).build())
                        .build())
                .addUserMessage(MealPrompt.userMessage(question))
                .build();
    }

    private static JsonOutputFormat.Schema schema() {
        JsonOutputFormat.Schema.Builder schema = JsonOutputFormat.Schema.builder();
        MealAnswer.SCHEMA.forEach((key, value) -> schema.putAdditionalProperty(key, JsonValue.from(value)));
        return schema.build();
    }

    /** Thinking blocks can come before the answer, so blocks are picked by type. */
    private static String text(Message answer) {
        return answer.content().stream().flatMap(block -> block.text().stream()).map(TextBlock::text)
                .collect(Collectors.joining());
    }

    private AiUsage usage(Usage usage) {
        long cacheWrite = usage.cacheCreationInputTokens().orElse(0L);
        long cacheRead = usage.cacheReadInputTokens().orElse(0L);
        double pricedInput = usage.inputTokens() + cacheWrite * CACHE_WRITE_PRICE + cacheRead * CACHE_READ_PRICE;
        double cost = (pricedInput * settings.inputPriceUsd() + usage.outputTokens() * settings.outputPriceUsd()) / TOKENS_PER_PRICE;
        return new AiUsage(usage.inputTokens() + cacheWrite + cacheRead, usage.outputTokens(), cost);
    }

    private static AiUnavailableException unavailable(String reason, AiUsage usage) {
        LOG.warn("AI food log call failed: {}", reason);
        return new AiUnavailableException(reason, usage);
    }
}
