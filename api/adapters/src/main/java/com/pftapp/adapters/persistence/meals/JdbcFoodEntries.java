package com.pftapp.adapters.persistence.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.FoodEntryStore;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Food entries, one row each (DAT-9). Saving the same id replaces the row. */
public class JdbcFoodEntries implements FoodEntryStore {

    private static final String COLUMNS = "id, entry_date, meal_type, kind, ref_id, name_sr, name_en, amount, kcal, "
            + "protein_g, fat_g, carbs_g, fiber_g, eaten, allergen_warning";

    private static final RowMapper<FoodEntry> ENTRY = (rs, row) -> new FoodEntry(
            rs.getObject("id", UUID.class),
            rs.getDate("entry_date").toLocalDate(),
            MealType.valueOf(rs.getString("meal_type")),
            EntryKind.valueOf(rs.getString("kind")),
            rs.getString("ref_id"),
            rs.getString("name_sr"),
            rs.getString("name_en"),
            rs.getDouble("amount"),
            new Nutrients(rs.getDouble("kcal"), rs.getDouble("protein_g"), rs.getDouble("fat_g"), rs.getDouble("carbs_g"),
                    rs.getDouble("fiber_g")),
            rs.getBoolean("eaten"),
            rs.getBoolean("allergen_warning"));

    private final JdbcClient jdbc;

    public JdbcFoodEntries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(UserId userId, FoodEntry entry) {
        Nutrients n = entry.nutrients();
        jdbc.sql("""
                        INSERT INTO food_entry (id, user_id, entry_date, meal_type, kind, ref_id, name_sr, name_en, amount,
                            kcal, protein_g, fat_g, carbs_g, fiber_g, eaten, allergen_warning)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT (id) DO UPDATE SET meal_type = EXCLUDED.meal_type, amount = EXCLUDED.amount,
                            kcal = EXCLUDED.kcal, protein_g = EXCLUDED.protein_g, fat_g = EXCLUDED.fat_g,
                            carbs_g = EXCLUDED.carbs_g, fiber_g = EXCLUDED.fiber_g, eaten = EXCLUDED.eaten
                        WHERE food_entry.user_id = EXCLUDED.user_id
                        """)
                .params(entry.id(), userId.value(), Date.valueOf(entry.date()), entry.mealType().name(),
                        entry.kind().name(), entry.refId(), entry.nameSr(), entry.nameEn(), entry.amount(), n.kcal(),
                        n.proteinG(), n.fatG(), n.carbsG(), n.fiberG(), entry.eaten(), entry.allergenWarning())
                .update();
    }

    @Override
    public Optional<FoodEntry> find(UserId userId, UUID entryId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM food_entry WHERE id = ? AND user_id = ?")
                .params(entryId, userId.value())
                .query(ENTRY)
                .optional();
    }

    @Override
    public void delete(UserId userId, UUID entryId) {
        jdbc.sql("DELETE FROM food_entry WHERE id = ? AND user_id = ?").params(entryId, userId.value()).update();
    }

    @Override
    public List<FoodEntry> between(UserId userId, LocalDate from, LocalDate to) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM food_entry WHERE user_id = ? AND entry_date BETWEEN ? AND ? "
                        + "ORDER BY entry_date, created_at, id")
                .params(userId.value(), Date.valueOf(from), Date.valueOf(to))
                .query(ENTRY)
                .list();
    }

    @Override
    public List<FoodEntry> all(UserId userId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM food_entry WHERE user_id = ? ORDER BY entry_date, created_at, id")
                .param(userId.value())
                .query(ENTRY)
                .list();
    }
}
