package com.pftapp.adapters.anthropic;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.pftapp.application.foodlog.AiOutcome;
import com.pftapp.application.foodlog.AiRequestReport;
import com.pftapp.application.foodlog.AiUsage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class Slf4jAiRequestLogTest {

    @Test
    @DisplayName("Guardrails: one log line per request with id, model, tokens, cost, cache, calls, outcome and latency")
    void line() {
        ListAppender<ILoggingEvent> logs = new ListAppender<>();
        logs.start();
        Logger logger = (Logger) LoggerFactory.getLogger(Slf4jAiRequestLog.class);
        logger.addAppender(logs);
        UUID id = UUID.fromString("00000000-0000-0000-0000-000000000001");

        new Slf4jAiRequestLog().report(new AiRequestReport(id, "claude-haiku-5-5", false, 2,
                new AiUsage(3000, 800, 0.0007), AiOutcome.DRAFTED, Duration.ofMillis(1234)));
        logger.detachAppender(logs);

        assertThat(logs.list).extracting(ILoggingEvent::getFormattedMessage).containsExactly(
                "AI food log request " + id + ": model=claude-haiku-5-5 cache=miss calls=2 inputTokens=3000 outputTokens=800"
                        + " costUsd=0.000700 outcome=DRAFTED latencyMs=1234");
    }
}
