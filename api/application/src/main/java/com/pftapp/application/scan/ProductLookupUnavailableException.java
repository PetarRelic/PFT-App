package com.pftapp.application.scan;

/** BAR-4: the product can't be looked up right now; the user can try again in a minute or photo the label. */
public class ProductLookupUnavailableException extends RuntimeException {

    public ProductLookupUnavailableException(String reason) {
        super(reason);
    }
}
