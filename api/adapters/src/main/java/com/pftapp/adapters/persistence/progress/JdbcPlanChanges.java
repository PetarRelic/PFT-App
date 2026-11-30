package com.pftapp.adapters.persistence.progress;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.progress.PlanChangeKind;
import com.pftapp.application.progress.PlanChangeStore;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.OptionalDouble;

/** Plan changes in the plan_change table, in the order they were answered (DAT-6). */
public class JdbcPlanChanges implements PlanChangeStore {

    private final JdbcClient jdbc;

    public JdbcPlanChanges(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<PlanChange> all(UserId userId) {
        return jdbc.sql("""
                        SELECT week_start, kind, kcal_change, step_change, weight_kg, accepted, answered_at
                        FROM plan_change WHERE user_id = ? ORDER BY answered_at, week_start
                        """)
                .param(userId.value())
                .query((rs, row) -> {
                    BigDecimal weight = rs.getBigDecimal("weight_kg");
                    return new PlanChange(rs.getObject("week_start", LocalDate.class),
                            PlanChangeKind.valueOf(rs.getString("kind")), rs.getInt("kcal_change"), rs.getInt("step_change"),
                            weight == null ? OptionalDouble.empty() : OptionalDouble.of(weight.doubleValue()),
                            rs.getBoolean("accepted"), rs.getTimestamp("answered_at").toInstant());
                })
                .list();
    }

    @Override
    public void save(UserId userId, PlanChange change) {
        jdbc.sql("""
                        INSERT INTO plan_change (user_id, week_start, kind, kcal_change, step_change, weight_kg, accepted, answered_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """)
                .params(userId.value(), change.weekStart(), change.kind().name(), change.kcalChange(), change.stepChange(),
                        change.weightKg().isPresent() ? BigDecimal.valueOf(change.weightKg().getAsDouble()) : null,
                        change.accepted(), Timestamp.from(change.answeredAt()))
                .update();
    }
}
