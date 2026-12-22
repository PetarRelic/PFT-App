package com.pftapp.adapters.persistence.foodlog;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcEntitlements;
import com.pftapp.application.account.Entitlement;
import com.pftapp.application.account.GrantedEntitlement;
import com.pftapp.application.account.UserId;
import com.pftapp.application.foodlog.AppLanguage;
import com.pftapp.application.foodlog.CachedDraft;
import com.pftapp.application.foodlog.DraftCacheKey;
import com.pftapp.domain.foodlog.AmountSource;
import com.pftapp.domain.foodlog.MealText;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FoodLogPersistenceTest {

    private static final Instant NOW = Instant.parse("2026-12-22T20:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 22);
    private static final DraftCacheKey EGGS = key("2 jaja");
    private static final CachedDraft DRAFT = new CachedDraft(List.of(
            new CachedDraft.Row("my:1", 110.5, AmountSource.ESTIMATED), new CachedDraft.Row("egg", 50, AmountSource.STATED)), NOW);

    private JdbcClient jdbc;
    private UserId petar;
    private UserId friend;

    private static DraftCacheKey key(String text) {
        return DraftCacheKey.of(new MealText(text), AppLanguage.SR, "prompt", "catalogue");
    }

    @BeforeEach
    void users() {
        jdbc = TestDatabase.freshJdbcClient();
        petar = addUser("petar@mail.com");
        friend = addUser("friend@mail.com");
    }

    private UserId addUser(String email) {
        UUID id = UUID.randomUUID();
        jdbc.sql("INSERT INTO user_account (id, email, password_hash, created_at) VALUES (?, ?, 'x', ?)")
                .params(id, email, Timestamp.from(NOW)).update();
        return new UserId(id);
    }

    private void grant(UserId user, String entitlement) {
        jdbc.sql("INSERT INTO user_entitlement (user_id, entitlement, granted_at) VALUES (?, ?, ?)")
                .params(user.value(), entitlement, Timestamp.from(NOW)).update();
    }

    @Test
    @DisplayName("ENT-1: a new account has no entitlement; a granted one is read with its time")
    void entitlements() {
        JdbcEntitlements entitlements = new JdbcEntitlements(jdbc);
        grant(petar, "AI_FOOD_LOG");

        assertThat(entitlements.of(petar)).containsExactly(new GrantedEntitlement(Entitlement.AI_FOOD_LOG, NOW));
        assertThat(entitlements.of(friend)).isEmpty();
        assertThatThrownBy(() -> grant(friend, "AI_FOOD_LGO")).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("CCH-2, CCH-4: a draft reads back as it was saved, for its own user only")
    void cache() {
        JdbcDraftCache cache = new JdbcDraftCache(jdbc);
        cache.save(petar, EGGS, DRAFT);

        assertThat(cache.find(petar, EGGS)).contains(DRAFT);
        assertThat(cache.find(friend, EGGS)).isEmpty();
        assertThat(cache.find(petar, key("3 jaja"))).isEmpty();
    }

    @Test
    @DisplayName("CCH-3, CCH-5: confirming again replaces the draft, and a draft can be removed")
    void replaceAndDelete() {
        JdbcDraftCache cache = new JdbcDraftCache(jdbc);
        cache.save(petar, EGGS, DRAFT);
        CachedDraft newer = new CachedDraft(DRAFT.rows().subList(0, 1), NOW.plusSeconds(60));

        cache.save(petar, EGGS, newer);
        assertThat(cache.find(petar, EGGS)).contains(newer);

        cache.delete(petar, EGGS);
        assertThat(cache.find(petar, EGGS)).isEmpty();
    }

    @Test
    @DisplayName("CCH-1: the phrase itself is not stored")
    void noText() {
        new JdbcDraftCache(jdbc).save(petar, EGGS, DRAFT);

        assertThat(jdbc.sql("SELECT to_jsonb(ai_draft_cache)::text FROM ai_draft_cache").query(String.class).single())
                .doesNotContain("jaja");
    }

    @Test
    @DisplayName("AIL-8: requests are counted per user and day, and stop at the limit even when they come together")
    void dailyUsage() {
        JdbcAiDailyUsage usage = new JdbcAiDailyUsage(jdbc);

        long allowed = IntStream.range(0, 20).parallel().filter(i -> usage.takeOne(petar, TODAY, 5)).count();

        assertThat(allowed).isEqualTo(5);
        assertThat(usage.takeOne(petar, TODAY.plusDays(1), 5)).isTrue();
        assertThat(usage.takeOne(friend, TODAY, 5)).isTrue();
    }

    @Test
    @DisplayName("NFR-05: entitlements, cached drafts and counts go with the account")
    void deletedWithAccount() {
        grant(petar, "AI_FOOD_LOG");
        new JdbcDraftCache(jdbc).save(petar, EGGS, DRAFT);
        new JdbcAiDailyUsage(jdbc).takeOne(petar, TODAY, 5);

        jdbc.sql("DELETE FROM user_account WHERE id = ?").param(petar.value()).update();

        for (String table : List.of("user_entitlement", "ai_draft_cache", "ai_daily_usage")) {
            assertThat(jdbc.sql("SELECT count(*) FROM " + table).query(Integer.class).single()).as(table).isZero();
        }
    }
}
