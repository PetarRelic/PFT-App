package com.pftapp.application.meals;

/** UFD-8: the user already has the most my foods allowed. Nothing is saved. */
public class MyFoodsLimitException extends RuntimeException {

    public MyFoodsLimitException() {
        super("Too many my foods");
    }
}
