package com.pftapp.application.session;

/** Port: unguessable random tokens. */
public interface TokenGenerator {

    String newToken();
}
