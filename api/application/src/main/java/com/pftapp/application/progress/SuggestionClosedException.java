package com.pftapp.application.progress;

/** The week has no open suggestion to answer (PROG-04d). */
public class SuggestionClosedException extends RuntimeException {

    public SuggestionClosedException() {
        super("The check-in has no open suggestion");
    }
}
