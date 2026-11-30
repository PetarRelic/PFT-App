package com.pftapp.adapters.persistence.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.MyMealStore;
import com.pftapp.application.meals.StoredMyMeal;
import com.pftapp.domain.food.MealType;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/** The user's own meals (DAT-9). Saving the same id replaces the meal and keeps its place in the list. */
public class JdbcMyMeals implements MyMealStore {

    private static final RowMapper<StoredMyMeal> MEAL = (rs, row) -> new StoredMyMeal(
            rs.getString("id"),
            rs.getString("name"),
            mealTypes(rs.getString("meal_types")),
            MealsJson.readIngredients(rs.getString("ingredients")));

    private final JdbcClient jdbc;

    public JdbcMyMeals(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(UserId userId, StoredMyMeal meal) {
        jdbc.sql("""
                        INSERT INTO my_meal (id, user_id, name, meal_types, ingredients) VALUES (?, ?, ?, ?, CAST(? AS JSONB))
                        ON CONFLICT (user_id, id) DO UPDATE SET name = EXCLUDED.name, meal_types = EXCLUDED.meal_types,
                            ingredients = EXCLUDED.ingredients
                        """)
                .params(meal.id(), userId.value(), meal.name(), column(meal.mealTypes()),
                        MealsJson.writeIngredients(meal.ingredients()))
                .update();
    }

    @Override
    public Optional<StoredMyMeal> find(UserId userId, String mealId) {
        return jdbc.sql("SELECT id, name, meal_types, ingredients FROM my_meal WHERE user_id = ? AND id = ?")
                .params(userId.value(), mealId)
                .query(MEAL)
                .optional();
    }

    @Override
    public void delete(UserId userId, String mealId) {
        jdbc.sql("DELETE FROM my_meal WHERE user_id = ? AND id = ?").params(userId.value(), mealId).update();
    }

    @Override
    public List<StoredMyMeal> all(UserId userId) {
        return jdbc.sql("SELECT id, name, meal_types, ingredients FROM my_meal WHERE user_id = ? ORDER BY created_at, id")
                .param(userId.value())
                .query(MEAL)
                .list();
    }

    private static String column(Set<MealType> types) {
        return types.stream().map(Enum::name).sorted().collect(Collectors.joining(","));
    }

    private static Set<MealType> mealTypes(String column) {
        return Arrays.stream(column.split(",")).map(MealType::valueOf).collect(Collectors.toSet());
    }
}
