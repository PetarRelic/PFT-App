package com.pftapp.domain.account;

import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Pattern;

/** An account's email, trimmed and in lower case (ACC-01d, ACC-01e). */
public record EmailAddress(String value) {

    private static final Pattern SHAPE = Pattern.compile("[^@\\s]+@[^@\\s]+\\.[^@\\s.]+");

    public EmailAddress {
        Objects.requireNonNull(value, "value");
    }

    public static Optional<EmailAddress> parse(String raw) {
        if (raw == null) {
            return Optional.empty();
        }
        String normalised = normalise(raw);
        return SHAPE.matcher(normalised).matches() ? Optional.of(new EmailAddress(normalised)) : Optional.empty();
    }

    /** ACC-03b: the user confirms a deletion by typing their email. */
    public boolean isConfirmedBy(String typed) {
        return typed != null && value.equals(normalise(typed));
    }

    private static String normalise(String raw) {
        return raw.strip().toLowerCase(Locale.ROOT);
    }
}
