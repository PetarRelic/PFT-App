package com.pftapp.domain.food;

import java.util.List;

/** DIN-6b: the catalogue foods the dinner helper may add as a protein top-up, in file order. */
public final class TopUpList {

    private static final String RESOURCE = "/catalogue/top-ups.csv";
    private static final String HEADER = "id";

    private final List<Food> foods;

    private TopUpList(List<Food> foods) {
        this.foods = List.copyOf(foods);
    }

    public static TopUpList standard(FoodCatalogue catalogue) {
        return parse(FoodCatalogue.resource(RESOURCE), catalogue);
    }

    /** Every id must be a catalogue food. */
    public static TopUpList parse(String csv, FoodCatalogue catalogue) {
        return new TopUpList(CatalogueColumns.dataLines(csv, HEADER).stream()
                .map(String::strip)
                .map(id -> catalogue.find(id).orElseThrow(() -> new IllegalArgumentException("Not a catalogue food: " + id)))
                .toList());
    }

    public List<Food> foods() {
        return foods;
    }
}
