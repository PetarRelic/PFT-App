package com.pftapp.adapters.rest.stepsync;

import com.pftapp.application.stepsync.SyncSteps;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** SYNC-05 to SYNC-11: a phone sends the day's steps with a step sync key instead of a login. */
@RestController
public class StepSyncController {

    private static final Logger LOG = LoggerFactory.getLogger(StepSyncController.class);
    private static final String BEARER = "Bearer ";

    private final SyncSteps syncSteps;

    public StepSyncController(SyncSteps syncSteps) {
        this.syncSteps = syncSteps;
    }

    @PostMapping("/api/sync/steps")
    SyncStepsResponse sync(@RequestHeader(name = HttpHeaders.AUTHORIZATION, required = false) String authorization,
                           @RequestBody SyncStepsRequest request) {
        SyncStepsResponse saved = SyncStepsResponse.from(
                syncSteps.sync(keyFrom(authorization), request.stepsValue(), request.day()));
        LOG.info("Step sync saved for {}", saved.date());
        return saved;
    }

    private static String keyFrom(String authorization) {
        if (authorization == null || !authorization.startsWith(BEARER)) {
            return null;
        }
        return authorization.substring(BEARER.length()).trim();
    }
}
