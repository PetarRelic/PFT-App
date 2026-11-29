package com.pftapp.application.health;

public record HealthReport(HealthStatus status, HealthStatus database) {

    public boolean isUp() {
        return status == HealthStatus.UP;
    }
}
