CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bank_accounts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(40) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_bank_accounts_user_name UNIQUE (user_id, name)
);

CREATE TABLE categories (
    id BIGSERIAL PRIMARY KEY,
    categoryname VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE transactions (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('CREDIT', 'DEBIT')),
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    category_id BIGINT REFERENCES categories(id),
    note VARCHAR(200),
    txn_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_txn_category_by_type CHECK (
        (type = 'DEBIT' AND category_id IS NOT NULL)
        OR (type = 'CREDIT' AND category_id IS NULL)
    )
);

CREATE INDEX idx_txn_account_date ON transactions(account_id, txn_date DESC, id DESC);
CREATE INDEX idx_txn_account_type ON transactions(account_id, type);