package com.pftapp.domain.food;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

/** One way to write Serbian text for comparing, whichever alphabet and accents the user typed. */
public final class SerbianText {

    private static final Map<Character, String> CYRILLIC = Map.ofEntries(
            Map.entry('а', "a"), Map.entry('б', "b"), Map.entry('в', "v"), Map.entry('г', "g"), Map.entry('д', "d"),
            Map.entry('ђ', "đ"), Map.entry('е', "e"), Map.entry('ж', "ž"), Map.entry('з', "z"), Map.entry('и', "i"),
            Map.entry('ј', "j"), Map.entry('к', "k"), Map.entry('л', "l"), Map.entry('љ', "lj"), Map.entry('м', "m"),
            Map.entry('н', "n"), Map.entry('њ', "nj"), Map.entry('о', "o"), Map.entry('п', "p"), Map.entry('р', "r"),
            Map.entry('с', "s"), Map.entry('т', "t"), Map.entry('ћ', "ć"), Map.entry('у', "u"), Map.entry('ф', "f"),
            Map.entry('х', "h"), Map.entry('ц', "c"), Map.entry('ч', "č"), Map.entry('џ', "dž"), Map.entry('ш', "š"));

    private SerbianText() {
    }

    /** Lower case, in the Latin alphabet; accents stay. */
    public static String lowerLatin(String value) {
        StringBuilder latin = new StringBuilder();
        for (char letter : value.toLowerCase(Locale.ROOT).toCharArray()) {
            latin.append(CYRILLIC.getOrDefault(letter, String.valueOf(letter)));
        }
        return latin.toString();
    }

    /** Lower case Latin with đ as dj and other accents removed (č, ć, š, ž). */
    public static String plain(String value) {
        String latin = lowerLatin(value.strip()).replace("đ", "dj");
        return Normalizer.normalize(latin, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }
}
