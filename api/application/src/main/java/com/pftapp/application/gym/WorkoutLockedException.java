package com.pftapp.application.gym;

/** GYM-03h: the workout can no longer be changed. */
public class WorkoutLockedException extends RuntimeException {

    public WorkoutLockedException() {
        super("The workout can no longer be changed");
    }
}
