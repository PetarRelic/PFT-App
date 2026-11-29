package com.pftapp.app;

import com.pftapp.adapters.persistence.health.JdbcDatabaseProbe;
import com.pftapp.adapters.rest.health.HealthController;
import com.pftapp.application.health.CheckHealth;
import com.pftapp.application.health.DatabaseProbe;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration(proxyBeanMethods = false)
class HealthConfiguration {

    @Bean
    DatabaseProbe databaseProbe(JdbcTemplate jdbcTemplate) {
        return new JdbcDatabaseProbe(jdbcTemplate);
    }

    @Bean
    CheckHealth checkHealth(DatabaseProbe databaseProbe) {
        return new CheckHealth(databaseProbe);
    }

    @Bean
    HealthController healthController(CheckHealth checkHealth) {
        return new HealthController(checkHealth);
    }
}
