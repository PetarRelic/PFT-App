package com.pftapp.domain.profile;

import java.util.EnumSet;
import java.util.OptionalDouble;
import java.util.Set;

/** Test data builder: a valid profile by default, changed one field at a time. */
public final class ProfileBuilder {

    private Sex sex = Sex.MALE;
    private int age = 35;
    private double heightCm = 180;
    private double weightKg = 95;
    private ActivityLevel activityLevel = ActivityLevel.MODERATE;
    private Experience experience = Experience.BEGINNER;
    private int daysPerWeek = 4;
    private int sessionMinutes = 60;
    private OptionalDouble goalWeightKg = OptionalDouble.empty();
    private Set<HealthCondition> healthConditions = EnumSet.noneOf(HealthCondition.class);

    private ProfileBuilder() {
    }

    public static ProfileBuilder aProfile() {
        return new ProfileBuilder();
    }

    public ProfileBuilder sex(Sex value) {
        sex = value;
        return this;
    }

    public ProfileBuilder age(int value) {
        age = value;
        return this;
    }

    public ProfileBuilder heightCm(double value) {
        heightCm = value;
        return this;
    }

    public ProfileBuilder weightKg(double value) {
        weightKg = value;
        return this;
    }

    public ProfileBuilder activityLevel(ActivityLevel value) {
        activityLevel = value;
        return this;
    }

    public ProfileBuilder daysPerWeek(int value) {
        daysPerWeek = value;
        return this;
    }

    public ProfileBuilder sessionMinutes(int value) {
        sessionMinutes = value;
        return this;
    }

    public ProfileBuilder goalWeightKg(double value) {
        goalWeightKg = OptionalDouble.of(value);
        return this;
    }

    public ProfileBuilder healthConditions(HealthCondition... values) {
        healthConditions = values.length == 0 ? EnumSet.noneOf(HealthCondition.class) : EnumSet.of(values[0], values);
        return this;
    }

    public Profile build() {
        return new Profile(sex, age, heightCm, weightKg, activityLevel, experience, daysPerWeek, sessionMinutes,
                goalWeightKg, healthConditions);
    }
}
