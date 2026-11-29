package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.domain.onboarding.Answers;

import java.util.HashMap;
import java.util.Map;

public class InMemoryAnswersStore implements AnswersStore {

    private final Map<UserId, Answers> answers = new HashMap<>();

    @Override
    public Answers load(UserId userId) {
        return answers.getOrDefault(userId, Answers.empty());
    }

    @Override
    public void save(UserId userId, Answers value) {
        answers.put(userId, value);
    }
}
