package com.pftapp.adapters.persistence.meals;

import com.pftapp.adapters.persistence.onboarding.EnumSets;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;

/** Each user's my foods (UFD-1, DAT-13). Saving the same id replaces the food. */
public class JdbcMyFoods implements MyFoodStore {

    private static final String COLUMNS = """
            id, name, kcal, protein_g, fat_g, carbs_g, fiber_g, sugars_g, saturated_fat_g, salt_g, serving_g, barcode,
            food_group, allergens, source""";

    private static final RowMapper<MyFood> FOOD = (rs, row) -> new MyFood(
            rs.getString("id"),
            rs.getString("name"),
            new MyFoodNutrients(rs.getDouble("kcal"), rs.getDouble("protein_g"), rs.getDouble("fat_g"),
                    rs.getDouble("carbs_g"), optional(rs, "fiber_g"), optional(rs, "sugars_g"),
                    optional(rs, "saturated_fat_g"), optional(rs, "salt_g")),
            optional(rs, "serving_g"),
            Optional.ofNullable(rs.getString("barcode")).map(Barcode::new),
            FoodCategory.valueOf(rs.getString("food_group")),
            EnumSets.fromColumn(rs.getString("allergens"), Allergen.class),
            MyFoodSource.valueOf(rs.getString("source")));

    private final JdbcClient jdbc;

    public JdbcMyFoods(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(UserId userId, MyFood food) {
        MyFoodNutrients values = food.per100g();
        jdbc.sql("""
                        INSERT INTO user_food (user_id, %s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT (user_id, id) DO UPDATE SET name = EXCLUDED.name, kcal = EXCLUDED.kcal,
                            protein_g = EXCLUDED.protein_g, fat_g = EXCLUDED.fat_g, carbs_g = EXCLUDED.carbs_g,
                            fiber_g = EXCLUDED.fiber_g, sugars_g = EXCLUDED.sugars_g,
                            saturated_fat_g = EXCLUDED.saturated_fat_g, salt_g = EXCLUDED.salt_g,
                            serving_g = EXCLUDED.serving_g, barcode = EXCLUDED.barcode, food_group = EXCLUDED.food_group,
                            allergens = EXCLUDED.allergens, source = EXCLUDED.source, updated_at = now()
                        """.formatted(COLUMNS))
                .params(userId.value(), food.id(), food.name(), values.kcal(), values.proteinG(), values.fatG(),
                        values.carbsG(), column(values.fiberG()), column(values.sugarsG()),
                        column(values.saturatedFatG()), column(values.saltG()), column(food.servingG()),
                        food.barcode().map(Barcode::value).orElse(null), food.group().name(),
                        EnumSets.toColumn(food.allergens()), food.source().name())
                .update();
    }

    @Override
    public Optional<MyFood> find(UserId userId, String id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM user_food WHERE user_id = ? AND id = ?")
                .params(userId.value(), id)
                .query(FOOD)
                .optional();
    }

    @Override
    public Optional<MyFood> findByBarcode(UserId userId, Barcode barcode) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM user_food WHERE user_id = ? AND barcode = ?")
                .params(userId.value(), barcode.value())
                .query(FOOD)
                .optional();
    }

    @Override
    public void delete(UserId userId, String id) {
        jdbc.sql("DELETE FROM user_food WHERE user_id = ? AND id = ?").params(userId.value(), id).update();
    }

    @Override
    public List<MyFood> all(UserId userId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM user_food WHERE user_id = ? ORDER BY created_at, id")
                .param(userId.value())
                .query(FOOD)
                .list();
    }

    @Override
    public int count(UserId userId) {
        return jdbc.sql("SELECT count(*) FROM user_food WHERE user_id = ?").param(userId.value()).query(Integer.class).single();
    }

    private static Double column(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }

    private static OptionalDouble optional(ResultSet rs, String column) throws SQLException {
        double value = rs.getDouble(column);
        return rs.wasNull() ? OptionalDouble.empty() : OptionalDouble.of(value);
    }
}
