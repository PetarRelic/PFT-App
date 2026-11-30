-- Milestone 6: food and meals (docs/specs/meals.md, DAT-9, DAT-10).

-- PRF-04e, PRF-04f: disliked single foods and exceptions, as catalogue food ids separated by commas.
ALTER TABLE profile ADD COLUMN disliked_foods TEXT;
ALTER TABLE profile ADD COLUMN food_exceptions TEXT;

-- DAY-1, DAY-4: one row per entry, with the names and nutrients kept as they were when it was added.
-- amount is servings for RECIPE and MY_MEAL, grams for FOOD.
CREATE TABLE food_entry (
    id               UUID             PRIMARY KEY,
    user_id          UUID             NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    entry_date       DATE             NOT NULL,
    meal_type        TEXT             NOT NULL,
    kind             TEXT             NOT NULL,
    ref_id           TEXT             NOT NULL,
    name_sr          TEXT             NOT NULL,
    name_en          TEXT             NOT NULL,
    amount           DOUBLE PRECISION NOT NULL,
    kcal             DOUBLE PRECISION NOT NULL,
    protein_g        DOUBLE PRECISION NOT NULL,
    fat_g            DOUBLE PRECISION NOT NULL,
    carbs_g          DOUBLE PRECISION NOT NULL,
    fiber_g          DOUBLE PRECISION NOT NULL,
    eaten            BOOLEAN          NOT NULL,
    allergen_warning BOOLEAN          NOT NULL,
    created_at       TIMESTAMPTZ      NOT NULL DEFAULT now()
);
CREATE INDEX food_entry_user_date ON food_entry (user_id, entry_date);

-- MEAL-9: the user's own meals, with ingredients as JSON [{foodId, grams}].
CREATE TABLE my_meal (
    id          TEXT        NOT NULL,
    user_id     UUID        NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    name        TEXT        NOT NULL,
    meal_types  TEXT        NOT NULL,
    ingredients JSONB       NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, id)
);

-- MEAL-10a: the training-day and rest-day templates, with their entries as JSON.
CREATE TABLE meal_template (
    user_id  UUID  NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    day_kind TEXT  NOT NULL,
    entries  JSONB NOT NULL,
    PRIMARY KEY (user_id, day_kind)
);

-- MEAL-10b: days that have had entries, and whether a template filled them, so a template fills a day only once.
CREATE TABLE food_day (
    user_id       UUID    NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    day_date      DATE    NOT NULL,
    from_template BOOLEAN NOT NULL,
    PRIMARY KEY (user_id, day_date)
);
