package com.pftapp.application.foodlog;

/** AIL-7, ENT-2: the account does not have this paid feature. */
public class PaidFeatureException extends RuntimeException {

    public PaidFeatureException() {
        super("The account does not have this paid feature");
    }
}
