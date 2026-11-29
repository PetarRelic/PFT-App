package com.pftapp.application.testing;

import com.pftapp.application.account.LoginAttempts;
import com.pftapp.domain.account.EmailAddress;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class InMemoryLoginAttempts implements LoginAttempts {

    private final Map<EmailAddress, List<Instant>> failures = new HashMap<>();

    @Override
    public List<Instant> failuresSince(EmailAddress email, Instant since) {
        return failures.getOrDefault(email, List.of()).stream().filter(failure -> !failure.isBefore(since)).toList();
    }

    @Override
    public void recordFailure(EmailAddress email, Instant at) {
        failures.computeIfAbsent(email, key -> new ArrayList<>()).add(at);
    }

    @Override
    public void clear(EmailAddress email) {
        failures.remove(email);
    }
}
