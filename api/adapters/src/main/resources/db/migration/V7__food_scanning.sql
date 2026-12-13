-- Food scanning (docs/specs/food-scanning.md, DAT-13).

-- UFD-1: each user's own foods, values per 100 g. Fiber, sugars, saturated fat, salt and serving may be unknown.
-- UFD-5: a barcode is unique among one user's foods.
CREATE TABLE user_food (
    id              TEXT             NOT NULL,
    user_id         UUID             NOT NULL REFERENCES user_account (id) ON DELETE CASCADE,
    name            TEXT             NOT NULL,
    kcal            DOUBLE PRECISION NOT NULL,
    protein_g       DOUBLE PRECISION NOT NULL,
    fat_g           DOUBLE PRECISION NOT NULL,
    carbs_g         DOUBLE PRECISION NOT NULL,
    fiber_g         DOUBLE PRECISION,
    sugars_g        DOUBLE PRECISION,
    saturated_fat_g DOUBLE PRECISION,
    salt_g          DOUBLE PRECISION,
    serving_g       DOUBLE PRECISION,
    barcode         TEXT,
    food_group      TEXT             NOT NULL,
    allergens       TEXT             NOT NULL,
    source          TEXT             NOT NULL,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ      NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, id),
    UNIQUE (user_id, barcode)
);

-- BAR-4: Open Food Facts answers, found or not, shared by all users. Holds no user data.
CREATE TABLE off_product_cache (
    barcode    TEXT        PRIMARY KEY,
    product    JSONB,
    fetched_at TIMESTAMPTZ NOT NULL
);
