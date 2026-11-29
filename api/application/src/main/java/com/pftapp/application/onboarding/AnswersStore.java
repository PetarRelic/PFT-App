package com.pftapp.application.onboarding;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.onboarding.Answers;

/** Port: the questionnaire answers of each user (PRF-00c). */
public interface AnswersStore {

    /** Empty answers when the user has not answered anything yet. */
    Answers load(UserId userId);

    void save(UserId userId, Answers answers);
}
