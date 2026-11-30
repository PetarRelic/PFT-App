package com.pftapp.domain.progress;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class NewWeightRuleTest {

    private static final double GOAL = 85;

    private final NewWeightRule rule = new NewWeightRule();

    @Test
    @DisplayName("ADJ-g, CHK-7: last CAL at 95.0 kg and a week average of 92.9 kg: CAL and MAC rerun with 92.9 kg")
    void adjG() {
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(92.94, 7), GOAL)).hasValue(92.9);
    }

    @Test
    @DisplayName("CHK-7: exactly 2 kg below counts; less than 2 kg below does not")
    void twoKilosBelow() {
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(93.0, 7), GOAL)).hasValue(93.0);
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(93.1, 7), GOAL)).isEmpty();
    }

    @Test
    @DisplayName("CHK-7: the week needs 4 weigh-ins (ADJ-1)")
    void needsFourWeighIns() {
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(92.0, 3), GOAL)).isEmpty();
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(92.0, 4), GOAL)).hasValue(92.0);
    }

    @Test
    @DisplayName("CHK-8: no new weight at or below the goal")
    void notAtTheGoal() {
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(85.0, 7), GOAL)).isEmpty();
        assertThat(rule.newProfileWeight(95.0, new WeekWeights(85.1, 7), GOAL)).hasValue(85.1);
    }
}
