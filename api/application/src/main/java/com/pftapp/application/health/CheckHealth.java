package com.pftapp.application.health;

/**
 * Use case: reports whether the API and the services it needs are up (SKL-01, SKL-02).
 */
public class CheckHealth {

    private final DatabaseProbe databaseProbe;

    public CheckHealth(DatabaseProbe databaseProbe) {
        this.databaseProbe = databaseProbe;
    }

    public HealthReport check() {
        HealthStatus database = HealthStatus.of(databaseProbe.isReachable());
        return new HealthReport(database, database);
    }
}
