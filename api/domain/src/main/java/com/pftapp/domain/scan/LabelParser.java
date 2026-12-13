package com.pftapp.domain.scan;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** SCN-4: reads per-100 g values from the text of a nutrition label (Serbian Latin or Cyrillic, or English). */
public final class LabelParser {

    private static final double KJ_PER_KCAL = 4.184;
    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS;

    /** Checked in this order, so the "od kojih" rows are claimed before their main rows. Matched on plain text. */
    private static final List<Map.Entry<LabelField, Pattern>> FIELD_WORDS = List.of(
            Map.entry(LabelField.SATURATED_FAT, Pattern.compile("zasicen|saturat|засићен|засицен", FLAGS)),
            Map.entry(LabelField.SUGARS, Pattern.compile("secer|sugar|шећер|шецер", FLAGS)),
            Map.entry(LabelField.KCAL, Pattern.compile("energ|енерг", FLAGS)),
            Map.entry(LabelField.FAT, Pattern.compile("\\bmast|\\bfat\\b|\\bмаст", FLAGS)),
            Map.entry(LabelField.CARBS, Pattern.compile("ugljen|ugljik|carbohydrat|угљен|угљик", FLAGS)),
            Map.entry(LabelField.FIBER, Pattern.compile("vlakn|fib(re|er)|влакн", FLAGS)),
            Map.entry(LabelField.PROTEIN, Pattern.compile("prote|belancevin|протеин|беланчевин|беланцевин", FLAGS)),
            Map.entry(LabelField.SALT, Pattern.compile("^\\W*(so|sol|со|сол)\\b|\\bsalt\\b", FLAGS)));

    private static final Pattern NUMBER = Pattern.compile(
            "(<\\s*)?(\\d+(?:[.,]\\d+)?)\\s*(kcal|ккал|kj|кј|кj|mg|мг|ml|мл|g|г|%)?", FLAGS);
    private static final Pattern OCR_NUMBER = Pattern.compile("\\d[\\dOoIl]*(?:[.,][\\dOoIl]+)?");
    private static final Pattern TRACES = Pattern.compile("tragov|traces|траго", FLAGS);
    private static final Pattern HUNDRED = Pattern.compile("100\\s*(g|ml|г|мл)", FLAGS);
    private static final Pattern PORTION = Pattern.compile("porcij|portion|serving|obrok|порциј|оброк", FLAGS);
    private static final Pattern KJ_WORD = Pattern.compile("kj|кј", FLAGS);
    private static final Pattern KCAL_WORD = Pattern.compile("kcal|ккал", FLAGS);

    private LabelParser() {
    }

    public static LabelReading parse(String text) {
        List<String> lines = Arrays.stream(text.split("\\R")).map(LabelParser::fixOcrNumbers).map(String::strip)
                .filter(line -> !line.isEmpty()).toList();
        int column = hundredGramColumn(lines);
        Map<LabelField, Double> values = new EnumMap<>(LabelField.class);
        for (int index = 0; index < lines.size(); index++) {
            int lineIndex = index;
            fieldOf(lines.get(index))
                    .filter(field -> !values.containsKey(field))
                    .ifPresent(field -> valueOf(field, valueLines(lines, lineIndex), column)
                            .ifPresent(value -> values.put(field, value)));
        }
        return new LabelReading(values);
    }

    private static Optional<LabelField> fieldOf(String line) {
        String plain = plain(line);
        return FIELD_WORDS.stream().filter(entry -> entry.getValue().matcher(plain).find()).map(Map.Entry::getKey).findFirst();
    }

    /** The field's own line, and the next one when it holds no field (OCR often splits a row). */
    private static String valueLines(List<String> lines, int index) {
        boolean nextHoldsValues = index + 1 < lines.size() && fieldOf(lines.get(index + 1)).isEmpty();
        return nextHoldsValues ? lines.get(index) + " " + lines.get(index + 1) : lines.get(index);
    }

    /** 0 when the 100 g column comes first or there is only one; 1 when a portion column comes before it. */
    private static int hundredGramColumn(List<String> lines) {
        return lines.stream()
                .filter(line -> HUNDRED.matcher(line).find() && PORTION.matcher(line).find())
                .findFirst()
                .map(line -> start(PORTION, line) < start(HUNDRED, line) ? 1 : 0)
                .orElse(0);
    }

    private static Optional<Double> valueOf(LabelField field, String text, int column) {
        return field == LabelField.KCAL ? kcal(text, column) : grams(text, column);
    }

    private static Optional<Double> grams(String text, int column) {
        List<Amount> amounts = amounts(text).stream().filter(Amount::isMass).toList();
        if (amounts.isEmpty()) {
            return TRACES.matcher(text).find() ? Optional.of(0.0) : Optional.empty();
        }
        return Optional.of(pick(amounts, column).value());
    }

    private static Optional<Double> kcal(String text, int column) {
        List<Amount> amounts = amounts(text);
        List<Amount> kcal = amounts.stream().filter(amount -> amount.unit().equals("kcal")).toList();
        if (!kcal.isEmpty()) {
            return Optional.of(pick(kcal, column).value());
        }
        List<Amount> kj = amounts.stream().filter(amount -> amount.unit().equals("kj")).toList();
        if (!kj.isEmpty()) {
            return Optional.of((double) Math.round(pick(kj, column).value() / KJ_PER_KCAL));
        }
        return kcalFromHeadedPair(text, amounts, column);
    }

    /** SCN-j: "kJ/kcal 1046/250" names the units once, before the numbers. */
    private static Optional<Double> kcalFromHeadedPair(String text, List<Amount> amounts, int column) {
        if (!KCAL_WORD.matcher(text).find()) {
            return Optional.empty();
        }
        boolean kjFirst = KJ_WORD.matcher(text).find() && start(KJ_WORD, text) < start(KCAL_WORD, text);
        int perColumn = KJ_WORD.matcher(text).find() ? 2 : 1;
        int index = column * perColumn + (kjFirst ? 1 : 0);
        if (index >= amounts.size()) {
            index = kjFirst ? 1 : 0;
        }
        return index < amounts.size() ? Optional.of(amounts.get(index).value()) : Optional.empty();
    }

    private static Amount pick(List<Amount> amounts, int column) {
        return column < amounts.size() ? amounts.get(column) : amounts.getFirst();
    }

    private static List<Amount> amounts(String text) {
        List<Amount> amounts = new ArrayList<>();
        Matcher matcher = NUMBER.matcher(text);
        while (matcher.find()) {
            double value = matcher.group(1) != null ? 0 : Double.parseDouble(matcher.group(2).replace(',', '.'));
            amounts.add(new Amount(value, Amount.unit(matcher.group(3))));
        }
        return amounts;
    }

    /** SCN-4: inside a number, O is 0 and l or I is 1. */
    private static String fixOcrNumbers(String line) {
        return OCR_NUMBER.matcher(line).replaceAll(match ->
                match.group().replaceAll("[Oo]", "0").replaceAll("[Il]", "1"));
    }

    private static int start(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.start() : -1;
    }

    /** Lower case without accents; Cyrillic letters stay. */
    private static String plain(String value) {
        String lower = value.toLowerCase(Locale.ROOT).replace("đ", "dj");
        String withoutAccents = Normalizer.normalize(lower, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return Normalizer.normalize(withoutAccents, Normalizer.Form.NFC);
    }

    private record Amount(double value, String unit) {

        static String unit(String raw) {
            if (raw == null) {
                return "";
            }
            String lower = raw.toLowerCase(Locale.ROOT);
            return switch (lower) {
                case "ккал" -> "kcal";
                case "кј", "кj" -> "kj";
                case "г" -> "g";
                case "мг" -> "mg";
                case "мл" -> "ml";
                default -> lower;
            };
        }

        boolean isMass() {
            return !unit.equals("%") && !unit.equals("kcal") && !unit.equals("kj");
        }
    }
}
