package com.pftapp.application.testing;

import com.pftapp.application.scan.CachedProduct;
import com.pftapp.application.scan.ProductCache;
import com.pftapp.domain.scan.Barcode;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryProductCache implements ProductCache {

    private final Map<Barcode, CachedProduct> answers = new HashMap<>();

    @Override
    public Optional<CachedProduct> find(Barcode barcode) {
        return Optional.ofNullable(answers.get(barcode));
    }

    @Override
    public void save(Barcode barcode, CachedProduct answer) {
        answers.put(barcode, answer);
    }
}
