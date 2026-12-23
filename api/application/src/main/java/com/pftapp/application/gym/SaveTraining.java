package com.pftapp.application.gym;

import com.pftapp.application.AllOrNothing;
import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.TrainingChoice;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;

/** ORG-12b: saves the training answers, and the weekdays when they are given, together or not at all. */
public class SaveTraining {

    private final SaveAnswers saveAnswers;
    private final MoveTrainingDays moveTrainingDays;
    private final AllOrNothing allOrNothing;

    public SaveTraining(SaveAnswers saveAnswers, MoveTrainingDays moveTrainingDays, AllOrNothing allOrNothing) {
        this.saveAnswers = saveAnswers;
        this.moveTrainingDays = moveTrainingDays;
        this.allOrNothing = allOrNothing;
    }

    public Answers save(UserId userId, TrainingChoice training, Optional<List<DayOfWeek>> weekdays) {
        allOrNothing.run(() -> {
            saveAnswers.saveTraining(userId, training);
            weekdays.ifPresent(days -> moveTrainingDays.move(userId, days));
        });
        return saveAnswers.load(userId);
    }
}
