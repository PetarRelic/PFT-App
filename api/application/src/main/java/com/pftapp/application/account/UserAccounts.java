package com.pftapp.application.account;

import com.pftapp.domain.account.EmailAddress;

import java.time.Instant;
import java.util.Optional;

/** Port: stored accounts. Deleting an account deletes all its data (DAT-2). */
public interface UserAccounts {

    /** @throws EmailTakenException when an account with this email exists */
    UserAccount create(EmailAddress email, String passwordHash, Instant createdAt);

    Optional<UserAccount> findByEmail(EmailAddress email);

    Optional<UserAccount> findById(UserId id);

    void delete(UserId id);
}
