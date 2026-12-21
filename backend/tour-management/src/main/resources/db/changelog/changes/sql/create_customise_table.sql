-- Custom tour tables (PostgreSQL)
-- Column names follow Spring Boot's default camelCase -> snake_case naming.
-- NOTE: assumes the CompanyEntity table is named companies with a BIGINT id.
--       Change the REFERENCES clause below if yours differs.

CREATE TABLE custom_customers (
                                  id        BIGSERIAL PRIMARY KEY,
                                  full_name VARCHAR(255),
                                  email     VARCHAR(255),
                                  phone     VARCHAR(255),
                                  address   VARCHAR(255)
);

CREATE TABLE custom_packages (
                                 id                    BIGSERIAL PRIMARY KEY,
                                 package_code          VARCHAR(255),
                                 title                 VARCHAR(255),
                                 base_tour_package_id  BIGINT,
                                 start_date            DATE,
                                 end_date              DATE,
                                 adults                INTEGER,
                                 children              INTEGER,
                                 currency              VARCHAR(255),
                                 status                VARCHAR(255),   -- ENQUIRY, QUOTED, CONFIRMED, CANCELLED
                                 total_price           NUMERIC(38,2),
                                 special_requests      VARCHAR(2000),
                                 company_id            BIGINT NOT NULL,
                                 customer_id           BIGINT NOT NULL,
                                 created_at            TIMESTAMP(6),
                                 CONSTRAINT uk_custom_packages_customer UNIQUE (customer_id),   -- @OneToOne
                                 CONSTRAINT fk_custom_packages_company
                                     FOREIGN KEY (company_id)  REFERENCES companies (id),
                                 CONSTRAINT fk_custom_packages_customer
                                     FOREIGN KEY (customer_id) REFERENCES custom_customers (id)
);

CREATE INDEX idx_custom_packages_company ON custom_packages (company_id);

CREATE TABLE custom_package_days (
                                     id                 BIGSERIAL PRIMARY KEY,
                                     day_number         INTEGER,
                                     tour_date          DATE,
                                     title              VARCHAR(255),
                                     description        VARCHAR(2000),
                                     custom_package_id  BIGINT NOT NULL,
                                     CONSTRAINT fk_custom_days_package
                                         FOREIGN KEY (custom_package_id) REFERENCES custom_packages (id) ON DELETE CASCADE
);

CREATE INDEX idx_custom_days_package ON custom_package_days (custom_package_id);

CREATE TABLE custom_day_travels (
                                    id                BIGSERIAL PRIMARY KEY,
                                    travel_mode       VARCHAR(255),
                                    from_location     VARCHAR(255),
                                    to_location       VARCHAR(255),
                                    reference_number  VARCHAR(255),
                                    departure_time    TIMESTAMP(6),
                                    arrival_time      TIMESTAMP(6),
                                    cost              NUMERIC(38,2),
                                    day_id            BIGINT NOT NULL,
                                    CONSTRAINT fk_custom_travels_day
                                        FOREIGN KEY (day_id) REFERENCES custom_package_days (id) ON DELETE CASCADE
);

CREATE INDEX idx_custom_travels_day ON custom_day_travels (day_id);

CREATE TABLE custom_day_stays (
                                  id              BIGSERIAL PRIMARY KEY,
                                  city_name       VARCHAR(255),
                                  hotel_name      VARCHAR(255),
                                  hotel_category  VARCHAR(255),
                                  room_type       VARCHAR(255),
                                  meal_plan       VARCHAR(255),
                                  cost            NUMERIC(38,2),
                                  day_id          BIGINT NOT NULL,
                                  CONSTRAINT fk_custom_stays_day
                                      FOREIGN KEY (day_id) REFERENCES custom_package_days (id) ON DELETE CASCADE
);

CREATE INDEX idx_custom_stays_day ON custom_day_stays (day_id);

CREATE TABLE custom_day_activities (
                                       id               BIGSERIAL PRIMARY KEY,
                                       activity_name    VARCHAR(255),
                                       description      VARCHAR(2000),
                                       sequence_number  INTEGER,
                                       cost             NUMERIC(38,2),
                                       day_id           BIGINT NOT NULL,
                                       CONSTRAINT fk_custom_activities_day
                                           FOREIGN KEY (day_id) REFERENCES custom_package_days (id) ON DELETE CASCADE
);

CREATE INDEX idx_custom_activities_day ON custom_day_activities (day_id);