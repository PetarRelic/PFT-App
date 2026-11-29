package com.pftapp.app;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/** Dates such as the plan date and the goal date are days in Serbia, where the users live. */
@Configuration(proxyBeanMethods = false)
class ClockConfiguration {

    static final ZoneId USERS_ZONE = ZoneId.of("Europe/Belgrade");

    @Bean
    Clock clock() {
        return Clock.system(USERS_ZONE);
    }
}
