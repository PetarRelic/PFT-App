package com.pftapp.application.scan;

import com.pftapp.domain.scan.Barcode;

import java.util.Optional;

/** Port: Open Food Facts (BAR-3). Only the barcode is sent (BAR-5). */
public interface ProductSource {

    /**
     * The product, or empty when OFF does not know the barcode.
     *
     * @throws ProductLookupUnavailableException when OFF fails, times out or our limit holds the call back (BAR-4)
     */
    Optional<ProductFacts> fetch(Barcode barcode);
}
