package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Port: the user's food entries (DAY-1, DAT-9). */
public interface FoodEntryStore {

    void save(UserId userId, FoodEntry entry);

    Optional<FoodEntry> find(UserId userId, UUID entryId);

    void delete(UserId userId, UUID entryId);

    /** Entries from one date to another, both included, in the order they were added. */
    List<FoodEntry> between(UserId userId, LocalDate from, LocalDate to);

    /** PRIV-01c: every entry, by date and then in the order they were added. */
    List<FoodEntry> all(UserId userId);
}
