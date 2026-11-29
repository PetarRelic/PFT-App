package com.pftapp.application.health;

public enum HealthStatus {
    UP,
    DOWN;

    static HealthStatus of(boolean up) {
        return up ? UP : DOWN;
    }
}
