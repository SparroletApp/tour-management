ALTER TABLE custom_day_activities
    ADD COLUMN images JSONB DEFAULT '[]'::jsonb;