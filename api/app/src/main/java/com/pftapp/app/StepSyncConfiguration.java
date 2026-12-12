package com.pftapp.app;

import com.pftapp.adapters.persistence.stepsync.JdbcStepSyncKeys;
import com.pftapp.adapters.rest.stepsync.StepSyncController;
import com.pftapp.adapters.rest.stepsync.StepSyncKeyController;
import com.pftapp.adapters.security.SecureRandomTokenGenerator;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.progress.DailyLogStore;
import com.pftapp.application.stepsync.InMemorySyncRequests;
import com.pftapp.application.stepsync.ManageStepSyncKey;
import com.pftapp.application.stepsync.StepSyncKeys;
import com.pftapp.application.stepsync.SyncSteps;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;

/** Wires step sync (docs/specs/step-sync.md) to its adapters. */
@Configuration(proxyBeanMethods = false)
class StepSyncConfiguration {

    @Bean
    StepSyncKeys stepSyncKeys(JdbcClient jdbc) {
        return new JdbcStepSyncKeys(jdbc);
    }

    @Bean
    ManageStepSyncKey manageStepSyncKey(UserAccounts accounts, StepSyncKeys keys, Clock clock) {
        return new ManageStepSyncKey(accounts, keys, new SecureRandomTokenGenerator(), clock);
    }

    @Bean
    SyncSteps syncSteps(StepSyncKeys keys, DailyLogStore logs, Clock clock) {
        return new SyncSteps(keys, new InMemorySyncRequests(), logs, clock);
    }

    @Bean
    StepSyncKeyController stepSyncKeyController(ManageStepSyncKey manageStepSyncKey) {
        return new StepSyncKeyController(manageStepSyncKey);
    }

    @Bean
    StepSyncController stepSyncController(SyncSteps syncSteps) {
        return new StepSyncController(syncSteps);
    }
}
