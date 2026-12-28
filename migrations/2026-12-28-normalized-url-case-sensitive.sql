-- Query values are case-sensitive: `?id=AbC` and `?id=abc` are two pages, and
-- the case-insensitive table collation merged them into one capture.
--
-- Run once against an existing database; `schema.sql` carries the same collation
-- for a fresh install. Existing keys stay unique under the stricter comparison.
ALTER TABLE captures
  MODIFY normalized_url VARCHAR(700)
    CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;
