package com.pftapp.application.account;

import com.pftapp.application.session.Session;
import com.pftapp.application.session.SessionIssuer;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.account.LoginThrottle;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/** ACC-02: log in with email and password, with the failed-attempt block (ACC-02c). */
public class LogIn {

    private final UserAccounts accounts;
    private final PasswordHasher hasher;
    private final LoginAttempts attempts;
    private final SessionIssuer sessions;
    private final Clock clock;
    private final LoginThrottle throttle = new LoginThrottle();
    private final String hashForUnknownEmails;

    public LogIn(UserAccounts accounts, PasswordHasher hasher, LoginAttempts attempts, SessionIssuer sessions, Clock clock) {
        this.accounts = accounts;
        this.hasher = hasher;
        this.attempts = attempts;
        this.sessions = sessions;
        this.clock = clock;
        this.hashForUnknownEmails = hasher.hash("password for timing of unknown emails");
    }

    public Session logIn(String rawEmail, String password) {
        EmailAddress email = EmailAddress.parse(rawEmail).orElseThrow(BadCredentialsException::new);
        Instant now = clock.instant();
        refuseWhileBlocked(email, now);

        Optional<UserAccount> account = accounts.findByEmail(email);
        if (!passwordMatches(account, password)) {
            attempts.recordFailure(email, now);
            throw new BadCredentialsException();
        }
        attempts.clear(email);
        return sessions.startFor(account.get().id());
    }

    private void refuseWhileBlocked(EmailAddress email, Instant now) {
        throttle.blockedUntil(attempts.failuresSince(email, now.minus(LoginThrottle.LOOK_BACK)), now)
                .ifPresent(until -> {
                    throw new TooManyAttemptsException(Duration.between(now, until));
                });
    }

    /** ACC-02b: an unknown email still costs one hash check, so both cases take about as long. */
    private boolean passwordMatches(Optional<UserAccount> account, String password) {
        String hash = account.map(UserAccount::passwordHash).orElse(hashForUnknownEmails);
        boolean matches = password != null && hasher.matches(password, hash);
        return account.isPresent() && matches;
    }
}
