ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS reverses_transaction_id UUID
        CONSTRAINT transactions_reverses_transaction_id_key UNIQUE
        REFERENCES transactions (transaction_id);

-- Before this column, Reverse stored the original's id in external_id and
-- posted the inverse type: X -> X_REVERSAL, and X_REVERSAL -> X for a reversal
-- of a reversal. Match on that type pairing so a plain forward transaction
-- tagged with another forward transaction's id is not taken for a reversal.
-- When a race double-reversed an original, the earliest reversal claims it.
UPDATE transactions t
SET reverses_transaction_id = earliest.original_id
FROM (
    SELECT DISTINCT ON (rev.external_id) rev.transaction_id, rev.external_id AS original_id
    FROM transactions rev
    JOIN transactions orig ON orig.transaction_id = rev.external_id
    WHERE rev.transaction_type = orig.transaction_type || '_REVERSAL'
       OR orig.transaction_type = rev.transaction_type || '_REVERSAL'
    ORDER BY rev.external_id, rev.created_at, rev.transaction_id
) earliest
WHERE t.transaction_id = earliest.transaction_id;
