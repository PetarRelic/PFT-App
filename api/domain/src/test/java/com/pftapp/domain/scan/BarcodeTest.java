package com.pftapp.domain.scan;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BarcodeTest {

    @Test
    @DisplayName("UFD-1a: an EAN-13 with a valid check digit is kept as it is")
    void ean13() {
        assertThat(Barcode.parse("8600043003055")).map(Barcode::value).contains("8600043003055");
    }

    @Test
    @DisplayName("UFD-1a: an EAN-8 with a valid check digit is kept as it is")
    void ean8() {
        assertThat(Barcode.parse("96385074")).map(Barcode::value).contains("96385074");
    }

    @Test
    @DisplayName("UFD-1a: a UPC-A is stored as EAN-13 with a leading 0")
    void upcA() {
        assertThat(Barcode.parse("036000291452")).map(Barcode::value).contains("0036000291452");
    }

    @Test
    @DisplayName("UFD-1a: spaces around and inside the typed code are ignored")
    void spaces() {
        assertThat(Barcode.parse(" 8 600043 003055 ")).map(Barcode::value).contains("8600043003055");
    }

    @ParameterizedTest
    @ValueSource(strings = {"8600043003051", "96385075", "036000291453", "12345", "86000430030551", "86000430030a1", ""})
    @DisplayName("UFD-1a: a wrong check digit, length or a letter is refused")
    void invalid(String code) {
        assertThat(Barcode.parse(code)).isEmpty();
    }

    @Test
    @DisplayName("UFD-1a: no code is refused")
    void none() {
        assertThat(Barcode.parse(null)).isEmpty();
    }
}
