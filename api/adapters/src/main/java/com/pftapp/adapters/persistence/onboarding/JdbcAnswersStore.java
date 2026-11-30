package com.pftapp.adapters.persistence.onboarding;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.domain.calories.Pace;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.onboarding.DietType;
import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.FoodChoice;
import com.pftapp.domain.onboarding.FoodGroup;
import com.pftapp.domain.onboarding.GoalChoice;
import com.pftapp.domain.onboarding.HealthChoice;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.HealthCondition;
import com.pftapp.domain.profile.Sex;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/** The questionnaire answers in the profile table; a step's columns stay NULL until it is answered. */
public class JdbcAnswersStore implements AnswersStore {

    private final JdbcClient jdbc;

    public JdbcAnswersStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Answers load(UserId userId) {
        return jdbc.sql("SELECT * FROM profile WHERE user_id = ?")
                .param(userId.value())
                .query((rs, row) -> toAnswers(rs))
                .optional()
                .orElse(Answers.empty());
    }

    @Override
    public void save(UserId userId, Answers answers) {
        Map<String, Object> columns = toColumns(answers);
        String names = String.join(", ", columns.keySet());
        String placeholders = String.join(", ", columns.keySet().stream().map(name -> ":" + name).toList());
        String updates = String.join(", ", columns.keySet().stream().map(name -> name + " = EXCLUDED." + name).toList());
        jdbc.sql("INSERT INTO profile (user_id, " + names + ") VALUES (:user_id, " + placeholders + ")"
                        + " ON CONFLICT (user_id) DO UPDATE SET " + updates)
                .param("user_id", userId.value())
                .params(columns)
                .update();
    }

    private static Map<String, Object> toColumns(Answers answers) {
        Map<String, Object> columns = new LinkedHashMap<>();
        Optional<BodyData> body = answers.body();
        columns.put("sex", body.map(value -> value.sex().name()).orElse(null));
        columns.put("birth_date", body.map(value -> Date.valueOf(value.birthDate())).orElse(null));
        columns.put("height_cm", body.map(BodyData::heightCm).orElse(null));
        columns.put("weight_kg", body.map(BodyData::weightKg).orElse(null));
        columns.put("activity_level", body.map(value -> value.activityLevel().name()).orElse(null));

        Optional<GoalChoice> goal = answers.goal();
        columns.put("goal_weight_kg", goal.map(GoalChoice::goalWeightKg).orElse(null));
        columns.put("pace", goal.map(value -> value.pace().name()).orElse(null));

        Optional<TrainingChoice> training = answers.training();
        columns.put("days_per_week", training.map(TrainingChoice::daysPerWeek).orElse(null));
        columns.put("session_minutes", training.map(TrainingChoice::sessionMinutes).orElse(null));
        columns.put("experience", training.map(value -> value.experience().name()).orElse(null));
        columns.put("equipment", training.map(value -> EnumSets.toColumn(value.equipment())).orElse(null));

        Optional<FoodChoice> food = answers.food();
        columns.put("diet_type", food.map(value -> value.dietType().name()).orElse(null));
        columns.put("allergies", food.map(value -> EnumSets.toColumn(value.allergies())).orElse(null));
        columns.put("disliked_groups", food.map(value -> EnumSets.toColumn(value.dislikedGroups())).orElse(null));
        columns.put("meals_per_day", food.map(FoodChoice::mealsPerDay).orElse(null));
        columns.put("carb_style", food.map(value -> value.carbStyle().name()).orElse(null));
        columns.put("disliked_foods", food.map(value -> IdSets.toColumn(value.dislikedFoods())).orElse(null));
        columns.put("food_exceptions", food.map(value -> IdSets.toColumn(value.exceptions())).orElse(null));

        Optional<HealthChoice> health = answers.health();
        columns.put("health_conditions", health.map(value -> EnumSets.toColumn(value.conditions())).orElse(null));
        columns.put("disclaimer_version", health.map(HealthChoice::disclaimerVersion).orElse(null));
        columns.put("disclaimer_accepted_at", health.map(value -> Timestamp.from(value.acceptedAt())).orElse(null));

        columns.put("plan_date", answers.planDate().map(Date::valueOf).orElse(null));
        columns.put("plan_start", answers.planStart().map(Date::valueOf).orElse(null));
        return columns;
    }

    private static Answers toAnswers(ResultSet rs) throws SQLException {
        return new Answers(body(rs), goal(rs), training(rs), food(rs), health(rs),
                date(rs, "plan_date"), date(rs, "plan_start"));
    }

    private static Optional<LocalDate> date(ResultSet rs, String column) throws SQLException {
        return Optional.ofNullable(rs.getDate(column)).map(Date::toLocalDate);
    }

    private static Optional<BodyData> body(ResultSet rs) throws SQLException {
        if (rs.getString("sex") == null) {
            return Optional.empty();
        }
        return Optional.of(new BodyData(
                Sex.valueOf(rs.getString("sex")),
                rs.getDate("birth_date").toLocalDate(),
                rs.getDouble("height_cm"),
                rs.getDouble("weight_kg"),
                ActivityLevel.valueOf(rs.getString("activity_level"))));
    }

    private static Optional<GoalChoice> goal(ResultSet rs) throws SQLException {
        if (rs.getString("pace") == null) {
            return Optional.empty();
        }
        return Optional.of(new GoalChoice(rs.getDouble("goal_weight_kg"), Pace.valueOf(rs.getString("pace"))));
    }

    private static Optional<TrainingChoice> training(ResultSet rs) throws SQLException {
        if (rs.getString("experience") == null) {
            return Optional.empty();
        }
        return Optional.of(new TrainingChoice(
                rs.getInt("days_per_week"),
                rs.getInt("session_minutes"),
                Experience.valueOf(rs.getString("experience")),
                EnumSets.fromColumn(rs.getString("equipment"), Equipment.class)));
    }

    private static Optional<FoodChoice> food(ResultSet rs) throws SQLException {
        if (rs.getString("diet_type") == null) {
            return Optional.empty();
        }
        return Optional.of(new FoodChoice(
                DietType.valueOf(rs.getString("diet_type")),
                EnumSets.fromColumn(rs.getString("allergies"), Allergen.class),
                EnumSets.fromColumn(rs.getString("disliked_groups"), FoodGroup.class),
                rs.getInt("meals_per_day"),
                CarbStyle.valueOf(rs.getString("carb_style")),
                IdSets.fromColumn(rs.getString("disliked_foods")),
                IdSets.fromColumn(rs.getString("food_exceptions"))));
    }

    private static Optional<HealthChoice> health(ResultSet rs) throws SQLException {
        if (rs.getTimestamp("disclaimer_accepted_at") == null) {
            return Optional.empty();
        }
        return Optional.of(new HealthChoice(
                EnumSets.fromColumn(rs.getString("health_conditions"), HealthCondition.class),
                rs.getInt("disclaimer_version"),
                rs.getTimestamp("disclaimer_accepted_at").toInstant()));
    }
}
