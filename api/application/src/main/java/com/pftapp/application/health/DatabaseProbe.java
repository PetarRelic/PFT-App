package com.pftapp.application.health;

/**
 * Port: tells whether the database answers right now.
 */
@FunctionalInterface
public interface DatabaseProbe {

    boolean isReachable();
}
