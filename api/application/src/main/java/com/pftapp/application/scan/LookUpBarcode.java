package com.pftapp.application.scan;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.domain.scan.Barcode;
import com.pftapp.domain.scan.ProductCachePolicy;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** BAR-2: my foods first, then Open Food Facts through our cache (BAR-4), then not found. */
public class LookUpBarcode {

    private final UserAccounts accounts;
    private final MyFoodStore myFoods;
    private final ProductCache cache;
    private final ProductSource source;
    private final Clock clock;

    public LookUpBarcode(UserAccounts accounts, MyFoodStore myFoods, ProductCache cache, ProductSource source, Clock clock) {
        this.accounts = accounts;
        this.myFoods = myFoods;
        this.cache = cache;
        this.source = source;
        this.clock = clock;
    }

    public BarcodeLookup lookUp(UserId userId, String code) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
        Barcode barcode = Barcode.parse(code)
                .orElseThrow(() -> new InvalidInputException(List.of(InputProblem.format("code"))));
        return myFoods.findByBarcode(userId, barcode)
                .<BarcodeLookup>map(BarcodeLookup.Mine::new)
                .orElseGet(() -> fromOpenFoodFacts(barcode));
    }

    private BarcodeLookup fromOpenFoodFacts(Barcode barcode) {
        Optional<ProductFacts> product = cachedOrFetched(barcode);
        return product.<BarcodeLookup>map(BarcodeLookup.FromOpenFoodFacts::new).orElseGet(BarcodeLookup.NotFound::new);
    }

    private Optional<ProductFacts> cachedOrFetched(Barcode barcode) {
        Instant now = clock.instant();
        Optional<CachedProduct> cached = cache.find(barcode)
                .filter(answer -> ProductCachePolicy.isFresh(answer.product().isPresent(), answer.fetchedAt(), now));
        if (cached.isPresent()) {
            return cached.get().product();
        }
        Optional<ProductFacts> fetched = source.fetch(barcode);
        cache.save(barcode, new CachedProduct(fetched, now));
        return fetched;
    }
}
