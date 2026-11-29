package com.pftapp.application.account;

import com.pftapp.domain.account.EmailAddress;

public record UserAccount(UserId id, EmailAddress email, String passwordHash) {
}
