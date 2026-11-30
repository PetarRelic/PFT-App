package com.pftapp.application.progress;

import com.pftapp.application.account.UserId;

import java.util.List;

/** Port: the answers to check-in suggestions and the CHK-7 weight updates (DAT-6). */
public interface PlanChangeStore {

    /** In the order they were saved. */
    List<PlanChange> all(UserId userId);

    void save(UserId userId, PlanChange change);
}
