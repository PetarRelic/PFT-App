package com.pftapp.application.account;

/** Port: one-way password hashing (ACC-01f). */
public interface PasswordHasher {

    String hash(String password);

    boolean matches(String password, String hash);
}
