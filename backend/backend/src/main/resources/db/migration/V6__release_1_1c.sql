-- 1. Soft delete support on transactions
ALTER TABLE transactions
    ADD COLUMN deleted_at TIMESTAMPTZ NULL;

CREATE INDEX idx_txn_account_active_date
    ON transactions (account_id, txn_date DESC, id DESC)
    WHERE deleted_at IS NULL;

-- 2. Custom categories per user (NULL user_id = built-in system category)
ALTER TABLE categories
    ADD COLUMN user_id BIGINT NULL REFERENCES users(id) ON DELETE CASCADE;

-- Drop old global unique constraint on categoryname safely
DO $$
DECLARE
    cname text;
BEGIN
    SELECT conname INTO cname
    FROM pg_constraint
    WHERE conrelid = 'categories'::regclass AND contype = 'u';
    IF cname IS NOT NULL THEN
        EXECUTE 'ALTER TABLE categories DROP CONSTRAINT ' || quote_ident(cname);
    END IF;
END $$;

-- Built-in categories stay globally unique; custom categories are unique per user
CREATE UNIQUE INDEX uq_categories_global_name
    ON categories (LOWER(categoryname))
    WHERE user_id IS NULL;

CREATE UNIQUE INDEX uq_categories_user_name
    ON categories (user_id, LOWER(categoryname))
    WHERE user_id IS NOT NULL;