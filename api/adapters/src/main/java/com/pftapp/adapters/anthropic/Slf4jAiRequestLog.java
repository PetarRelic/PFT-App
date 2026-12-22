package com.pftapp.adapters.anthropic;

import com.pftapp.application.foodlog.AiRequestLog;
import com.pftapp.application.foodlog.AiRequestReport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Locale;

/** One log line per request for a draft, without user id or meal text (Guardrails). */
public class Slf4jAiRequestLog implements AiRequestLog {

    private static final Logger LOG = LoggerFactory.getLogger(Slf4jAiRequestLog.class);

    @Override
    public void report(AiRequestReport report) {
        LOG.info("AI food log request {}: model={} cache={} calls={} inputTokens={} outputTokens={} costUsd={} outcome={} latencyMs={}",
                report.requestId(), report.model(), report.cacheHit() ? "hit" : "miss", report.calls(),
                report.usage().inputTokens(), report.usage().outputTokens(),
                String.format(Locale.ROOT, "%.6f", report.usage().costUsd()), report.outcome(), report.latency().toMillis());
    }
}
