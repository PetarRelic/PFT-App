package com.pftapp.adapters.persistence.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.meals.MealTemplateStore;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.EnumMap;
import java.util.Map;

/** The training-day and rest-day templates (DAT-9). */
public class JdbcMealTemplates implements MealTemplateStore {

    private final JdbcClient jdbc;

    public JdbcMealTemplates(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(UserId userId, MealTemplate template) {
        jdbc.sql("""
                        INSERT INTO meal_template (user_id, day_kind, entries) VALUES (?, ?, CAST(? AS JSONB))
                        ON CONFLICT (user_id, day_kind) DO UPDATE SET entries = EXCLUDED.entries
                        """)
                .params(userId.value(), template.kind().name(), MealsJson.writeTemplate(template.entries()))
                .update();
    }

    @Override
    public void delete(UserId userId, DayKind kind) {
        jdbc.sql("DELETE FROM meal_template WHERE user_id = ? AND day_kind = ?").params(userId.value(), kind.name()).update();
    }

    @Override
    public Map<DayKind, MealTemplate> all(UserId userId) {
        Map<DayKind, MealTemplate> templates = new EnumMap<>(DayKind.class);
        jdbc.sql("SELECT day_kind, entries FROM meal_template WHERE user_id = ?")
                .param(userId.value())
                .query((rs, row) -> new MealTemplate(DayKind.valueOf(rs.getString("day_kind")),
                        MealsJson.readTemplate(rs.getString("entries"))))
                .list()
                .forEach(template -> templates.put(template.kind(), template));
        return templates;
    }
}
