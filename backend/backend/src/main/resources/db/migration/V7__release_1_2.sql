-- 1. Transfer support on transactions
ALTER TABLE transactions
    ADD COLUMN is_transfer BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN transfer_group_id UUID NULL;

ALTER TABLE transactions
    DROP CONSTRAINT chk_txn_category_by_type;

ALTER TABLE transactions
    ADD CONSTRAINT chk_txn_category_by_type CHECK (
        (is_transfer = TRUE AND category_id IS NULL)
        OR (is_transfer = FALSE AND (
            (type = 'DEBIT' AND category_id IS NOT NULL)
            OR (type = 'CREDIT' AND category_id IS NULL)
        ))
    );

CREATE INDEX idx_txn_transfer_group ON transactions (transfer_group_id) WHERE transfer_group_id IS NOT NULL;

-- 2. Recurring transactions table
CREATE TABLE recurring_transactions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id BIGINT NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('CREDIT', 'DEBIT')),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    category_id BIGINT NULL REFERENCES categories(id),
    note VARCHAR(200) NULL,
    frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY')),
    next_run_date DATE NOT NULL,
    end_date DATE NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_recurring_category_by_type CHECK (
        (type = 'DEBIT' AND category_id IS NOT NULL)
        OR (type = 'CREDIT' AND category_id IS NULL)
    )
);

CREATE INDEX idx_recurring_due ON recurring_transactions (active, next_run_date);