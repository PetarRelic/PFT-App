package com.pftapp.adapters.persistence.privacy;

import com.pftapp.adapters.persistence.TestDatabase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * PRIV-01f: every table that holds a user's rows is either in the export or left out on purpose (PRIV-01d).
 * A new table fails this test until it is added to one of the two lists below, and, when exported,
 * to {@code UserDataSources} and the export response.
 */
class ExportCoverageTest {

    private static final Set<String> EXPORTED = Set.of(
            "user_account", "profile", "training_schedule", "own_exercise", "workout", "daily_log", "plan_change",
            "food_entry", "my_meal", "meal_template", "step_sync_key", "user_food", "user_entitlement");

    /** Security data and bookkeeping that is not about the user (PRIV-01d); AI drafts hold a code, not the text (CCH-1). */
    private static final Set<String> NOT_EXPORTED = Set.of("refresh_token", "food_day", "ai_draft_cache", "ai_daily_usage");

    @Test
    @DisplayName("PRIV-01f: every table with a user_id column is exported or named as left out")
    void everyUserTableIsCovered() {
        JdbcClient jdbc = TestDatabase.freshJdbcClient();

        Set<String> userTables = new HashSet<>(jdbc.sql("""
                        SELECT table_name FROM information_schema.columns
                        WHERE table_schema = current_schema() AND column_name = 'user_id'""")
                .query(String.class)
                .list());
        userTables.add("user_account");

        Set<String> covered = new HashSet<>(EXPORTED);
        covered.addAll(NOT_EXPORTED);
        assertThat(userTables).containsExactlyInAnyOrderElementsOf(covered);
    }
}
