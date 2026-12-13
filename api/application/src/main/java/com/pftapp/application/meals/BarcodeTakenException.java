package com.pftapp.application.meals;

/** UFD-5: another of the user's foods already has this barcode. Nothing is saved. */
public class BarcodeTakenException extends RuntimeException {

    public BarcodeTakenException() {
        super("This barcode is already saved with another food");
    }
}
