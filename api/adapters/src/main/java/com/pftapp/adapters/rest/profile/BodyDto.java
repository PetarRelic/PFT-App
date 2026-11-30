package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Sex;

import java.time.LocalDate;

public record BodyDto(Sex sex, LocalDate birthDate, Double heightCm, Double weightKg, ActivityLevel activityLevel) {

    public static BodyDto from(BodyData body) {
        return new BodyDto(body.sex(), body.birthDate(), body.heightCm(), body.weightKg(), body.activityLevel());
    }

    BodyData toDomain() {
        new RequiredFields()
                .check(sex, "sex")
                .check(birthDate, "birthDate")
                .check(heightCm, "heightCm")
                .check(weightKg, "weightKg")
                .check(activityLevel, "activityLevel")
                .throwIfMissing();
        return new BodyData(sex, birthDate, heightCm, weightKg, activityLevel);
    }
}
