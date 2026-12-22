package com.pftapp.application.foodlog;

/** Port: where requests for a draft are reported. */
@FunctionalInterface
public interface AiRequestLog {

    void report(AiRequestReport report);
}
