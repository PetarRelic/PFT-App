package com.pftapp.application.stepsync;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.session.TokenGenerator;
import com.pftapp.application.session.TokenHash;

import java.time.Clock;
import java.util.Optional;

/** Creates, shows and revokes my step sync key in Profile (SYNC-01 to SYNC-04). */
public class ManageStepSyncKey {

    /** SYNC-02: tells people and log scanners what the key is for. */
    static final String PREFIX = "pft_steps_";

    private final UserAccounts accounts;
    private final StepSyncKeys keys;
    private final TokenGenerator tokens;
    private final Clock clock;

    public ManageStepSyncKey(UserAccounts accounts, StepSyncKeys keys, TokenGenerator tokens, Clock clock) {
        this.accounts = accounts;
        this.keys = keys;
        this.tokens = tokens;
        this.clock = clock;
    }

    public Optional<StepSyncKeyView> status(UserId userId) {
        return keys.findFor(userId).map(StepSyncKey::view);
    }

    /** SYNC-01, SYNC-03: the new key, shown once; any earlier key stops working. */
    public String create(UserId userId) {
        accounts.findById(userId).orElseThrow(AccountNotFoundException::new);
        String key = PREFIX + tokens.newToken();
        keys.replace(new StepSyncKey(userId, TokenHash.of(key), clock.instant(), Optional.empty()));
        return key;
    }

    /** SYNC-04. */
    public void revoke(UserId userId) {
        keys.deleteFor(userId);
    }
}
