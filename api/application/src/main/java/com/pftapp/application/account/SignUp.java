package com.pftapp.application.account;

import com.pftapp.application.session.Session;
import com.pftapp.application.session.SessionIssuer;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.account.PasswordPolicy;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** ACC-01: create an account and log it in. */
public class SignUp {

    private final UserAccounts accounts;
    private final PasswordHasher hasher;
    private final SessionIssuer sessions;
    private final Clock clock;
    private final PasswordPolicy passwordPolicy = new PasswordPolicy();

    public SignUp(UserAccounts accounts, PasswordHasher hasher, SessionIssuer sessions, Clock clock) {
        this.accounts = accounts;
        this.hasher = hasher;
        this.sessions = sessions;
        this.clock = clock;
    }

    public Session signUp(String rawEmail, String password) {
        Optional<EmailAddress> email = EmailAddress.parse(rawEmail);
        requireValidInput(email, password);
        if (accounts.findByEmail(email.get()).isPresent()) {
            throw new EmailTakenException();
        }
        UserAccount account = accounts.create(email.get(), hasher.hash(password), clock.instant());
        return sessions.startFor(account.id());
    }

    private void requireValidInput(Optional<EmailAddress> email, String password) {
        List<InputProblem> problems = new ArrayList<>();
        if (email.isEmpty()) {
            problems.add(InputProblem.format("email"));
        }
        if (!passwordPolicy.allows(password)) {
            problems.add(InputProblem.length("password", PasswordPolicy.MIN_LENGTH, PasswordPolicy.MAX_LENGTH));
        }
        if (!problems.isEmpty()) {
            throw new InvalidInputException(problems);
        }
    }
}
