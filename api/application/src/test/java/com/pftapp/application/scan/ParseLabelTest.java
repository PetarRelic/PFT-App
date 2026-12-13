package com.pftapp.application.scan;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.domain.scan.LabelField;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ParseLabelTest {

    private final ParseLabel parseLabel = new ParseLabel();

    @Test
    @DisplayName("SCN-3: the read text becomes values per 100 g")
    void parses() {
        assertThat(parseLabel.parse("Proteini 32 g").value(LabelField.PROTEIN)).hasValue(32);
    }

    @Test
    @DisplayName("SCN-3: text over 5,000 characters is refused")
    void tooLong() {
        assertThatThrownBy(() -> parseLabel.parse("x".repeat(5001))).isInstanceOf(InvalidInputException.class);
        assertThat(parseLabel.parse("x".repeat(5000)).found()).isEmpty();
    }
}
