-- GYM-01g, DAT-8: week 1 of the gym plan starts at the first plan date, which profile edits no longer move.
ALTER TABLE profile ADD COLUMN plan_start DATE;

-- Profile edits may already have moved plan_date, so the first logged workout can be earlier.
UPDATE profile p
SET plan_start = LEAST(p.plan_date, (SELECT MIN(w.session_date) FROM workout w WHERE w.user_id = p.user_id))
WHERE p.plan_date IS NOT NULL;
