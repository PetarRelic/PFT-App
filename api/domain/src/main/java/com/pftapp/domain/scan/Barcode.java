package com.pftapp.domain.scan;

import java.util.Optional;

/** UFD-1a: a product barcode (EAN-13, EAN-8 or UPC-A) with a valid check digit. UPC-A is kept as EAN-13. */
public record Barcode(String value) {

    private static final int EAN_8 = 8;
    private static final int UPC_A = 12;
    private static final int EAN_13 = 13;

    public static Optional<Barcode> parse(String typed) {
        if (typed == null) {
            return Optional.empty();
        }
        String digits = typed.replaceAll("\\s", "");
        if (!digits.matches("\\d+") || !hasKnownLength(digits) || !hasValidCheckDigit(digits)) {
            return Optional.empty();
        }
        return Optional.of(new Barcode(digits.length() == UPC_A ? "0" + digits : digits));
    }

    private static boolean hasKnownLength(String digits) {
        int length = digits.length();
        return length == EAN_8 || length == UPC_A || length == EAN_13;
    }

    /** GS1: from the right, digits before the check digit are weighted 3, 1, 3, 1, ... */
    private static boolean hasValidCheckDigit(String digits) {
        int last = digits.length() - 1;
        int sum = 0;
        for (int i = 0; i < last; i++) {
            int weight = (last - i) % 2 == 1 ? 3 : 1;
            sum += Character.digit(digits.charAt(i), 10) * weight;
        }
        return (10 - sum % 10) % 10 == Character.digit(digits.charAt(last), 10);
    }
}
