package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.foodlog.CachedDraft;
import com.pftapp.application.foodlog.DraftCache;
import com.pftapp.application.foodlog.DraftCacheKey;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryDraftCache implements DraftCache {

    private record Entry(UserId userId, DraftCacheKey key) {
    }

    private final Map<Entry, CachedDraft> drafts = new HashMap<>();

    @Override
    public Optional<CachedDraft> find(UserId userId, DraftCacheKey key) {
        return Optional.ofNullable(drafts.get(new Entry(userId, key)));
    }

    @Override
    public void save(UserId userId, DraftCacheKey key, CachedDraft draft) {
        drafts.put(new Entry(userId, key), draft);
    }

    @Override
    public void delete(UserId userId, DraftCacheKey key) {
        drafts.remove(new Entry(userId, key));
    }

    public int size() {
        return drafts.size();
    }
}
