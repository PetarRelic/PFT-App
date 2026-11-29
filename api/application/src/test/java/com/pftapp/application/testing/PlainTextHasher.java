package com.pftapp.application.testing;

import com.pftapp.application.account.PasswordHasher;

import java.util.ArrayList;
import java.util.List;

/** Test double: "hashes" by prefixing, and records which hashes were checked. */
public class PlainTextHasher implements PasswordHasher {

    private final List<String> checkedHashes = new ArrayList<>();

    @Override
    public String hash(String password) {
        return "hashed:" + password;
    }

    @Override
    public boolean matches(String password, String hash) {
        checkedHashes.add(hash);
        return hash.equals(hash(password));
    }

    public List<String> checkedHashes() {
        return checkedHashes;
    }
}
