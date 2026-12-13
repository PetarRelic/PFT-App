package com.pftapp.application.scan;

import java.time.Instant;
import java.util.Optional;

/** BAR-4: an Open Food Facts answer, found or not, and when it was fetched. */
public record CachedProduct(Optional<ProductFacts> product, Instant fetchedAt) {
}
