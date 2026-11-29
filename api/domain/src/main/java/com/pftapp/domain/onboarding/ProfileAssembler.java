package com.pftapp.domain.onboarding;

import com.pftapp.domain.profile.Experience;
import com.pftapp.domain.profile.Profile;

import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.Set;

/**
 * Builds the rules' {@link Profile} from the answers. Steps not answered yet get neutral, valid values,
 * so the rules of the answered steps can run on their own (ONB-1). Callers only read the results
 * that belong to answered steps.
 */
final class ProfileAssembler {

    static final TrainingChoice NEUTRAL_TRAINING = new TrainingChoice(3, 60, Experience.BEGINNER, Set.of());

    private ProfileAssembler() {
    }

    static Profile assemble(Answers answers, LocalDate today) {
        BodyData body = answers.body().orElseThrow(() -> new IllegalStateException("Body data is not answered"));
        TrainingChoice training = answers.training().orElse(NEUTRAL_TRAINING);
        OptionalDouble goal = answers.goal().map(choice -> OptionalDouble.of(choice.goalWeightKg())).orElse(OptionalDouble.empty());
        return new Profile(
                body.sex(),
                body.ageOn(today),
                body.heightCm(),
                body.weightKg(),
                body.activityLevel(),
                training.experience(),
                training.daysPerWeek(),
                training.sessionMinutes(),
                goal,
                answers.health().map(HealthChoice::conditions).orElse(Set.of()));
    }
}
