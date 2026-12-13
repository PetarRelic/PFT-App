package com.pftapp.application.testing;

import com.pftapp.application.scan.ProductFacts;
import com.pftapp.application.scan.ProductLookupUnavailableException;
import com.pftapp.application.scan.ProductSource;
import com.pftapp.domain.scan.Barcode;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** Open Food Facts in tests: knows the products put in, counts the calls, and can be made to fail. */
public class FakeProductSource implements ProductSource {

    private final Map<Barcode, ProductFacts> products = new HashMap<>();
    private int calls;
    private boolean unavailable;

    public void knows(String barcode, ProductFacts product) {
        products.put(Barcode.parse(barcode).orElseThrow(), product);
    }

    public void failing(boolean unavailable) {
        this.unavailable = unavailable;
    }

    public int calls() {
        return calls;
    }

    @Override
    public Optional<ProductFacts> fetch(Barcode barcode) {
        calls++;
        if (unavailable) {
            throw new ProductLookupUnavailableException("OFF answered 503");
        }
        return Optional.ofNullable(products.get(barcode));
    }
}
