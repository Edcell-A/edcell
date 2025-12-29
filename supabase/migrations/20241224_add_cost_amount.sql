-- Add cost_amount to Transactions for Profit Calculation
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS cost_amount DECIMAL(10,2) DEFAULT 0;
