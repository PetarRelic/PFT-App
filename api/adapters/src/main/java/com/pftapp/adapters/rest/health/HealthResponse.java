package com.pftapp.adapters.rest.health;

import com.pftapp.application.health.HealthReport;
import com.pftapp.application.health.HealthStatus;

/**
 * JSON body of GET /api/health, as defined by HealthReport in contract/openapi.yaml.
 */
record HealthResponse(HealthStatus status, HealthStatus database) {

    static HealthResponse from(HealthReport report) {
        return new HealthResponse(report.status(), report.database());
    }
}
