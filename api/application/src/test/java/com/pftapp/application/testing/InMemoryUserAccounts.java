package com.pftapp.application.testing;

import com.pftapp.application.account.EmailTakenException;
import com.pftapp.application.account.UserAccount;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.account.EmailAddress;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public class InMemoryUserAccounts implements UserAccounts {

    private final Map<UserId, UserAccount> accounts = new LinkedHashMap<>();

    @Override
    public UserAccount create(EmailAddress email, String passwordHash, Instant createdAt) {
        if (findByEmail(email).isPresent()) {
            throw new EmailTakenException();
        }
        UserAccount account = new UserAccount(new UserId(UUID.randomUUID()), email, passwordHash, createdAt);
        accounts.put(account.id(), account);
        return account;
    }

    @Override
    public Optional<UserAccount> findByEmail(EmailAddress email) {
        return accounts.values().stream().filter(account -> account.email().equals(email)).findFirst();
    }

    @Override
    public Optional<UserAccount> findById(UserId id) {
        return Optional.ofNullable(accounts.get(id));
    }

    @Override
    public void delete(UserId id) {
        accounts.remove(id);
    }

    public int count() {
        return accounts.size();
    }
}
