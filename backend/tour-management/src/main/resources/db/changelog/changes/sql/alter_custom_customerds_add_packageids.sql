-- PostgreSQL. Run this first, then alter_custom_packages.sql (which drops custom_packages.customer_id).

-- 1. New columns (company_id stays nullable until it is backfilled)
ALTER TABLE custom_customers
    ADD COLUMN IF NOT EXISTS company_id BIGINT NULL,
    ADD COLUMN IF NOT EXISTS tour_package_id BIGINT NULL,
    ADD COLUMN IF NOT EXISTS custom_package_id BIGINT NULL,
    ADD COLUMN IF NOT EXISTS status VARCHAR(255) NOT NULL DEFAULT 'ENQUIRED';

-- also safe if the status column already existed as nullable
UPDATE custom_customers SET status = 'ENQUIRED' WHERE status IS NULL;
ALTER TABLE custom_customers ALTER COLUMN status SET DEFAULT 'ENQUIRED';
ALTER TABLE custom_customers ALTER COLUMN status SET NOT NULL;

-- 2. Notes: @ElementCollection table (one row per note)
CREATE TABLE IF NOT EXISTS custom_customer_notes (
                                                     customer_id BIGINT NOT NULL,
                                                     note        VARCHAR(255),
    CONSTRAINT fk_custom_customer_notes_customer
    FOREIGN KEY (customer_id) REFERENCES custom_customers (id) ON DELETE CASCADE
    );

CREATE INDEX IF NOT EXISTS idx_custom_customer_notes_customer
    ON custom_customer_notes (customer_id);

-- 3. Foreign keys
ALTER TABLE custom_customers
    ADD CONSTRAINT fk_custom_customers_tour_package
        FOREIGN KEY (tour_package_id) REFERENCES tour_packages (id) ON DELETE SET NULL;

ALTER TABLE custom_customers
    ADD CONSTRAINT fk_custom_customers_custom_package
        FOREIGN KEY (custom_package_id) REFERENCES custom_packages (id) ON DELETE SET NULL;

-- one-to-one: a custom package belongs to at most one customer
ALTER TABLE custom_customers
    ADD CONSTRAINT uq_custom_customers_custom_package UNIQUE (custom_package_id);

-- 4. Carry over existing links (custom_packages.customer_id -> custom_customers.custom_package_id)
UPDATE custom_customers cc
SET custom_package_id = cp.id
    FROM custom_packages cp
WHERE cp.customer_id = cc.id;

-- 5. Backfill company_id from the linked custom package
UPDATE custom_customers cc
SET company_id = cp.company_id
    FROM custom_packages cp
WHERE cp.id = cc.custom_package_id
  AND cc.company_id IS NULL;

-- Fallback: customers without a custom package, use the tour package's company
UPDATE custom_customers cc
SET company_id = tp.company_id
    FROM tour_packages tp
WHERE tp.id = cc.tour_package_id
  AND cc.company_id IS NULL;

-- Check for leftovers before enforcing NOT NULL:
--   SELECT id FROM custom_customers WHERE company_id IS NULL;

-- 6. Enforce company_id
ALTER TABLE custom_customers
    ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE custom_customers
    ADD CONSTRAINT fk_custom_customers_company
        FOREIGN KEY (company_id) REFERENCES companies (id);

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_custom_customers_company ON custom_customers (company_id);
CREATE INDEX IF NOT EXISTS idx_custom_customers_tour_package ON custom_customers (tour_package_id);