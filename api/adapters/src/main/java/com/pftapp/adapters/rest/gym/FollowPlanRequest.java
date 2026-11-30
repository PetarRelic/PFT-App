package com.pftapp.adapters.rest.gym;

import com.pftapp.adapters.rest.RequiredFields;

public record FollowPlanRequest(Boolean followPlan) {

    boolean follow() {
        new RequiredFields().check(followPlan, "followPlan").throwIfMissing();
        return followPlan;
    }
}
