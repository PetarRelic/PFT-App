package com.pftapp.application;

/** Port: runs work whose changes are all saved, or none of them when it throws. */
@FunctionalInterface
public interface AllOrNothing {

    void run(Runnable work);
}
