package com.pftapp.adapters.security;

import com.pftapp.application.account.PasswordHasher;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

/** ACC-01f: Argon2id with Spring Security's recommended settings (16 MB memory, 2 iterations). */
public class Argon2PasswordHasher implements PasswordHasher {

    private final Argon2PasswordEncoder encoder = Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();

    @Override
    public String hash(String password) {
        return encoder.encode(password);
    }

    @Override
    public boolean matches(String password, String hash) {
        return encoder.matches(password, hash);
    }
}
