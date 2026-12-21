ALTER TABLE custom_day_stays
    ADD COLUMN images JSONB DEFAULT '[]'::jsonb;