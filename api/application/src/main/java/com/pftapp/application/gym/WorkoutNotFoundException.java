package com.pftapp.application.gym;

/** WRK-6: no workout with this id belongs to the caller. */
public class WorkoutNotFoundException extends RuntimeException {

    public WorkoutNotFoundException() {
        super("Workout not found");
    }
}
