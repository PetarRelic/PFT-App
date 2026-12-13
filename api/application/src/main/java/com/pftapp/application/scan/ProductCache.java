package com.pftapp.application.scan;

import com.pftapp.domain.scan.Barcode;

import java.util.Optional;

/** Port: Open Food Facts answers kept in our database (BAR-4, DAT-13). Holds no user data. */
public interface ProductCache {

    Optional<CachedProduct> find(Barcode barcode);

    void save(Barcode barcode, CachedProduct answer);
}
