package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.session.RefreshTokens;
import com.pftapp.application.session.StoredRefreshToken;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryRefreshTokens implements RefreshTokens {

    private final Map<String, StoredRefreshToken> tokens = new HashMap<>();

    @Override
    public void save(StoredRefreshToken token) {
        tokens.put(token.hash(), token);
    }

    @Override
    public Optional<StoredRefreshToken> findByHash(String hash) {
        return Optional.ofNullable(tokens.get(hash));
    }

    @Override
    public boolean markUsed(String hash, Instant at) {
        StoredRefreshToken token = tokens.get(hash);
        if (token == null || token.usedAt().isPresent()) {
            return false;
        }
        tokens.put(hash, token.usedAt(at));
        return true;
    }

    @Override
    public void delete(String hash) {
        tokens.remove(hash);
    }

    @Override
    public void deleteAllFor(UserId userId) {
        tokens.values().removeIf(token -> token.userId().equals(userId));
    }

    public long countFor(UserId userId) {
        return tokens.values().stream().filter(token -> token.userId().equals(userId)).count();
    }
}
