-- Add paid_amount to transactions to track partial payments on pending debts
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10,2) DEFAULT 0;

-- Optional: Update existing pending transactions to have 0 paid_amount (already default, but good for clarity)
UPDATE transactions SET paid_amount = 0 WHERE paid_amount IS NULL;
