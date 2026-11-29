package com.pftapp.application.account;

/** ACC-01b: an account with this email already exists. */
public class EmailTakenException extends RuntimeException {

    public EmailTakenException() {
        super("EmailTaken");
    }
}
