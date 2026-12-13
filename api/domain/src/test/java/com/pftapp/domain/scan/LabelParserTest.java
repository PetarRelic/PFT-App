package com.pftapp.domain.scan;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static com.pftapp.domain.scan.LabelField.CARBS;
import static com.pftapp.domain.scan.LabelField.FAT;
import static com.pftapp.domain.scan.LabelField.FIBER;
import static com.pftapp.domain.scan.LabelField.KCAL;
import static com.pftapp.domain.scan.LabelField.PROTEIN;
import static com.pftapp.domain.scan.LabelField.SALT;
import static com.pftapp.domain.scan.LabelField.SATURATED_FAT;
import static com.pftapp.domain.scan.LabelField.SUGARS;
import static org.assertj.core.api.Assertions.assertThat;

class LabelParserTest {

    private static final String SCN_A = """
            Nutritivna vrednost na 100 g
            Energetska vrednost 1046 kJ / 250 kcal
            Masti 12 g
            od kojih zasićene masne kiseline 7,5 g
            Ugljeni hidrati 3,2 g
            od kojih šećeri 3,2 g
            Proteini 32 g
            So 1,1 g
            """;

    private static LabelReading parse(String text) {
        return LabelParser.parse(text);
    }

    @Test
    @DisplayName("SCN-a: a Serbian label gives every value, 'od kojih' rows apart from their main rows")
    void scnA() {
        LabelReading reading = parse(SCN_A);

        assertThat(reading.value(KCAL)).hasValue(250);
        assertThat(reading.value(FAT)).hasValue(12);
        assertThat(reading.value(SATURATED_FAT)).hasValue(7.5);
        assertThat(reading.value(CARBS)).hasValue(3.2);
        assertThat(reading.value(SUGARS)).hasValue(3.2);
        assertThat(reading.value(PROTEIN)).hasValue(32);
        assertThat(reading.value(SALT)).hasValue(1.1);
        assertThat(reading.value(FIBER)).isEmpty();
    }

    @Test
    @DisplayName("SCN-b: with kJ only, kcal = kJ ÷ 4.184, rounded")
    void scnB() {
        LabelReading reading = parse("Energija 837 kJ\nMasti 2 g\nUgljeni hidrati 30 g\nProteini 15 g");

        assertThat(reading.value(KCAL)).hasValue(200);
        assertThat(reading.value(FAT)).hasValue(2);
        assertThat(reading.value(CARBS)).hasValue(30);
        assertThat(reading.value(PROTEIN)).hasValue(15);
    }

    @Test
    @DisplayName("SCN-c: the 100 g column wins over the portion column")
    void scnC() {
        LabelReading reading = parse("na 100 g    po porciji (30 g)\nProteini 20 g 6 g");

        assertThat(reading.value(PROTEIN)).hasValue(20);
    }

    @Test
    @DisplayName("SCN-d: '<0,5' reads as 0")
    void scnD() {
        assertThat(parse("So <0,5 g").value(SALT)).hasValue(0);
        assertThat(parse("Salt < 0.5 g").value(SALT)).hasValue(0);
    }

    @Test
    @DisplayName("SCN-d: 'tragovi' and 'traces' read as 0")
    void scnDTraces() {
        assertThat(parse("Šećeri tragovi").value(SUGARS)).hasValue(0);
        assertThat(parse("Sugars traces").value(SUGARS)).hasValue(0);
    }

    @Test
    @DisplayName("SCN-e: a missing line is not found")
    void scnE() {
        LabelReading reading = parse("Masti 2 g\nUgljeni hidrati 30 g");

        assertThat(reading.value(PROTEIN)).isEmpty();
        assertThat(reading.found()).containsExactlyInAnyOrder(FAT, CARBS);
    }

    @Test
    @DisplayName("SCN-f: Serbian Cyrillic field words")
    void scnF() {
        LabelReading reading = parse("Протеини 32 г\nМасти 12 г");

        assertThat(reading.value(PROTEIN)).hasValue(32);
        assertThat(reading.value(FAT)).hasValue(12);
    }

    @Test
    @DisplayName("SCN-g: the 100 g column wins when it is the second column")
    void scnG() {
        LabelReading reading = parse("po porciji (40 g)   na 100 g\nProteini 8 g 20 g");

        assertThat(reading.value(PROTEIN)).hasValue(20);
    }

    @Test
    @DisplayName("SCN-h: a letter O read inside a number is a zero")
    void scnH() {
        assertThat(parse("Proteini 2O,5 g").value(PROTEIN)).hasValue(20.5);
        assertThat(parse("Masti 1l g").value(FAT)).hasValue(11);
    }

    @Test
    @DisplayName("SCN-i: an English label gives the same values as SCN-a")
    void scnI() {
        LabelReading reading = parse("""
                Nutrition per 100 g
                Energy 1046 kJ / 250 kcal
                Fat 12 g
                of which saturates 7.5 g
                Carbohydrate 3.2 g
                of which sugars 3.2 g
                Fibre 0.8 g
                Protein 32 g
                Salt 1.1 g
                """);

        assertThat(reading.value(KCAL)).hasValue(250);
        assertThat(reading.value(FAT)).hasValue(12);
        assertThat(reading.value(SATURATED_FAT)).hasValue(7.5);
        assertThat(reading.value(CARBS)).hasValue(3.2);
        assertThat(reading.value(SUGARS)).hasValue(3.2);
        assertThat(reading.value(FIBER)).hasValue(0.8);
        assertThat(reading.value(PROTEIN)).hasValue(32);
        assertThat(reading.value(SALT)).hasValue(1.1);
    }

    @Test
    @DisplayName("SCN-j: 'kJ/kcal 1046/250' takes the number in the kcal place")
    void scnJ() {
        assertThat(parse("Energija kJ/kcal 1046/250").value(KCAL)).hasValue(250);
    }

    @Test
    @DisplayName("SCN-4: values on the line under the field word are used")
    void valueOnNextLine() {
        LabelReading reading = parse("Proteini\n32 g\nMasti 12 g");

        assertThat(reading.value(PROTEIN)).hasValue(32);
        assertThat(reading.value(FAT)).hasValue(12);
    }

    @Test
    @DisplayName("SCN-4: field words ignore case and accents; 'ugljikohidrati' and 'belančevine' are known")
    void otherWords() {
        LabelReading reading = parse("UGLJIKOHIDRATI 40 g\nBelancevine 9 g\nDijetna vlakna 3 g\nSECERI 4 g");

        assertThat(reading.value(CARBS)).hasValue(40);
        assertThat(reading.value(PROTEIN)).hasValue(9);
        assertThat(reading.value(FIBER)).hasValue(3);
        assertThat(reading.value(SUGARS)).hasValue(4);
    }

    @Test
    @DisplayName("SCN-4: percentages of the daily intake are not values")
    void percentages() {
        assertThat(parse("Masti 17 % 12 g").value(FAT)).hasValue(12);
    }

    @Test
    @DisplayName("SCN-4: words that merely contain 'so' are not salt")
    void notSalt() {
        assertThat(parse("Soja lecitin 2 g").value(SALT)).isEmpty();
    }

    @Test
    @DisplayName("SCN-4: the first line for a field wins")
    void firstWins() {
        assertThat(parse("Proteini 20 g\nProteini 6 g").value(PROTEIN)).hasValue(20);
    }

    @Test
    @DisplayName("SCN-3: empty text gives nothing")
    void empty() {
        assertThat(parse("").found()).isEmpty();
    }
}
