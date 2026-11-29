package com.pftapp.adapters.persistence.health;

import com.pftapp.application.health.DatabaseProbe;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;

public class JdbcDatabaseProbe implements DatabaseProbe {

    private static final String TRIVIAL_QUERY = "SELECT 1";

    private final JdbcTemplate jdbcTemplate;

    public JdbcDatabaseProbe(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean isReachable() {
        try {
            return Integer.valueOf(1).equals(jdbcTemplate.queryForObject(TRIVIAL_QUERY, Integer.class));
        } catch (DataAccessException unreachable) {
            return false;
        }
    }
}
