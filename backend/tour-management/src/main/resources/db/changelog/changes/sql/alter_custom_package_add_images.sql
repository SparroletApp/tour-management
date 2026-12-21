ALTER TABLE custom_packages
    ADD COLUMN images JSONB DEFAULT '[]'::jsonb;