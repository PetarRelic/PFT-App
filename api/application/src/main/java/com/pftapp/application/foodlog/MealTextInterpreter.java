package com.pftapp.application.foodlog;

import java.time.Duration;

/** Port: the AI that finds foods, amounts and per-100 g values in a text. It has no access to anything else. */
public interface MealTextInterpreter {

    /**
     * One AI call.
     *
     * @throws AiUnavailableException when there is no usable answer within the time limit
     */
    MealInterpretation interpret(MealQuestion question, Duration timeLimit);

    /** CCH-1, CCH-6: changes whenever the prompt does. */
    String promptVersion();

    String model();
}
