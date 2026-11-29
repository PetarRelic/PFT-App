package com.pftapp.application.account;

/** ACC-02b: email or password is incorrect, without saying which. */
public class BadCredentialsException extends RuntimeException {

    public BadCredentialsException() {
        super("BadCredentials");
    }
}
