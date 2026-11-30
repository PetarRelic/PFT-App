package com.pftapp.domain.progress;

/** The daily step target: 8,000 (EXP-6) plus the increases from ADJ-4 (LOG-2). */
public final class StepTarget {

    public static final int BASE = 8000;

    private StepTarget() {
    }

    public static int withBonus(int bonus) {
        return BASE + bonus;
    }
}
