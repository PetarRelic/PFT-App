package com.pftapp.adapters.rest.meals;

import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.meals.TemplateEntry;
import com.pftapp.domain.food.MealType;

import java.util.List;

/** MEAL-10a. */
public record MealTemplateResponse(DayKind dayKind, List<Entry> entries) {

    record Entry(MealType mealType, EntryKind kind, String refId, String nameSr, String nameEn, double amount,
                 NutrientsResponse nutrients) {

        static Entry from(TemplateEntry entry) {
            return new Entry(entry.mealType(), entry.kind(), entry.refId(), entry.nameSr(), entry.nameEn(),
                    entry.amount(), NutrientsResponse.from(entry.nutrients()));
        }
    }

    public static MealTemplateResponse from(MealTemplate template) {
        return new MealTemplateResponse(template.kind(), template.entries().stream().map(Entry::from).toList());
    }
}
