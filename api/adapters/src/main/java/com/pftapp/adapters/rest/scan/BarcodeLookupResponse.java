package com.pftapp.adapters.rest.scan;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pftapp.adapters.rest.meals.FoodValuesDto;
import com.pftapp.adapters.rest.meals.MyFoodResponse;
import com.pftapp.application.scan.BarcodeLookup;
import com.pftapp.application.scan.ProductFacts;
import com.pftapp.domain.onboarding.Allergen;
import com.pftapp.domain.scan.Barcode;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** BAR-2 (contract schema BarcodeLookup). */
@JsonInclude(JsonInclude.Include.NON_NULL)
record BarcodeLookupResponse(Result result, String code, MyFoodResponse myFood, Product product, List<String> missing) {

    enum Result {
        MINE,
        OFF,
        NOT_FOUND
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Product(String name, FoodValuesDto per100g, Double servingG, Set<Allergen> allergens) {

        static Product from(ProductFacts facts) {
            Double serving = facts.servingG().isPresent() ? facts.servingG().getAsDouble() : null;
            return new Product(facts.name(), FoodValuesDto.from(facts.per100g()), serving, new TreeSet<>(facts.allergens()));
        }
    }

    /** The typed code was checked by the lookup, so it parses here. */
    static BarcodeLookupResponse from(String typedCode, BarcodeLookup lookup) {
        String code = Barcode.parse(typedCode).map(Barcode::value).orElse(typedCode);
        return switch (lookup) {
            case BarcodeLookup.Mine mine -> new BarcodeLookupResponse(Result.MINE, code, MyFoodResponse.from(mine.food()), null, null);
            case BarcodeLookup.FromOpenFoodFacts off -> new BarcodeLookupResponse(Result.OFF, code, null,
                    Product.from(off.product()), off.product().missing().stream().map(FoodValuesDto::fieldName).toList());
            case BarcodeLookup.NotFound notFound -> new BarcodeLookupResponse(Result.NOT_FOUND, code, null, null, null);
        };
    }
}
