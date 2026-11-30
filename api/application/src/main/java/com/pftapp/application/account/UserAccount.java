package com.pftapp.application.account;

import com.pftapp.domain.account.EmailAddress;

import java.time.Instant;

public record UserAccount(UserId id, EmailAddress email, String passwordHash, Instant createdAt) {
}
