package com.pftapp.adapters.persistence.account;

import com.pftapp.application.account.Entitlement;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.GrantedEntitlement;
import com.pftapp.application.account.UserId;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.List;

/** Each account's paid features (ENT-1). */
public class JdbcEntitlements implements Entitlements {

    private final JdbcClient jdbc;

    public JdbcEntitlements(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<GrantedEntitlement> of(UserId userId) {
        return jdbc.sql("SELECT entitlement, granted_at FROM user_entitlement WHERE user_id = ? ORDER BY entitlement")
                .param(userId.value())
                .query((rs, row) -> new GrantedEntitlement(Entitlement.valueOf(rs.getString("entitlement")),
                        rs.getTimestamp("granted_at").toInstant()))
                .list();
    }
}
