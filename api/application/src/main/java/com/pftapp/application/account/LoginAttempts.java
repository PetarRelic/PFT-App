package com.pftapp.application.account;

import com.pftapp.domain.account.EmailAddress;

import java.time.Instant;
import java.util.List;

/** Port: failed logins per email (ACC-02c, ACC-02d). */
public interface LoginAttempts {

    List<Instant> failuresSince(EmailAddress email, Instant since);

    void recordFailure(EmailAddress email, Instant at);

    void clear(EmailAddress email);
}
