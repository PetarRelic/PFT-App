-- Milestone 14: sleep log (docs/specs/sleep-log.md, DAT-14).

-- Last night's sleep joins the day's weight, waist and steps; each value stays optional (SLP-01a, SLP-01b).
ALTER TABLE daily_log
    ADD COLUMN sleep_hours   NUMERIC(4, 2) CHECK (sleep_hours BETWEEN 0 AND 16),
    ADD COLUMN sleep_quality SMALLINT CHECK (sleep_quality BETWEEN 1 AND 5),
    DROP CONSTRAINT daily_log_check,
    ADD CONSTRAINT daily_log_has_a_value
        CHECK (num_nonnulls(weight_kg, waist_cm, steps, sleep_hours, sleep_quality) > 0);
