package com.pftapp.application.account;

/** ACC-03b: the typed email does not match the account. */
public class ConfirmationMismatchException extends RuntimeException {

    public ConfirmationMismatchException() {
        super("ConfirmationMismatch");
    }
}
