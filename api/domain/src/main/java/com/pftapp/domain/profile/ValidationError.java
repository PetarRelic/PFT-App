package com.pftapp.domain.profile;

import java.util.Optional;

/** One failed validation rule; OUT_OF_RANGE names the field (VAL-2). */
public record ValidationError(ValidationErrorCode code, Optional<ProfileField> field) {

    public static ValidationError of(ValidationErrorCode code) {
        return new ValidationError(code, Optional.empty());
    }

    public static ValidationError outOfRange(ProfileField field) {
        return new ValidationError(ValidationErrorCode.OUT_OF_RANGE, Optional.of(field));
    }
}
