package com.pftapp.application.privacy;

import java.time.Instant;

/** PRIV-01c: the account as the user knows it. The password hash is left out (PRIV-01d). */
public record AccountData(String email, Instant createdAt) {
}
