package com.pftapp.adapters.persistence.health;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JdbcDatabaseProbeTest {

    private final JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
    private final JdbcDatabaseProbe probe = new JdbcDatabaseProbe(jdbcTemplate);

    @Test
    @DisplayName("SKL-01: the database is reachable when a trivial query answers 1")
    void reachableWhenQueryAnswers() {
        when(jdbcTemplate.queryForObject(anyString(), eq(Integer.class))).thenReturn(1);

        assertThat(probe.isReachable()).isTrue();
    }

    @Test
    @DisplayName("SKL-02: the database is not reachable when the connection fails")
    void notReachableWhenConnectionFails() {
        when(jdbcTemplate.queryForObject(anyString(), eq(Integer.class)))
                .thenThrow(new DataAccessResourceFailureException("connection refused"));

        assertThat(probe.isReachable()).isFalse();
    }
}
