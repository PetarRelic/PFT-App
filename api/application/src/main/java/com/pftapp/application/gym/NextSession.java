package com.pftapp.application.gym;

import com.pftapp.domain.gym.SessionType;

import java.time.LocalDate;

/** GYM-02b. */
public record NextSession(LocalDate date, SessionType type) {
}
