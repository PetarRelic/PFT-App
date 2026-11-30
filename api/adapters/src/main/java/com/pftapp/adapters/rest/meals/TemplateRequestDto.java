package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.RequiredFields;

import java.time.LocalDate;

/** MEAL-10a: the day whose entries become the template. */
record TemplateRequestDto(LocalDate fromDate) {

    LocalDate checked() {
        new RequiredFields().check(fromDate, "fromDate").throwIfMissing();
        return fromDate;
    }
}
