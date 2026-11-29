package com.pftapp.application.account;

/** AUT-5: the caller's account no longer exists. */
public class AccountNotFoundException extends RuntimeException {

    public AccountNotFoundException() {
        super("AccountNotFound");
    }
}
