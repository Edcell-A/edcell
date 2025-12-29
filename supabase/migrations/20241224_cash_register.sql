-- Create Cash Registers Table
CREATE TABLE IF NOT EXISTS cash_registers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  opened_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  closed_at TIMESTAMP WITH TIME ZONE,
  initial_balance DECIMAL(10,2) DEFAULT 0,
  final_balance DECIMAL(10,2),
  status TEXT DEFAULT 'open', -- 'open', 'closed'
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS (Open for Anon for MVP)
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for anon" ON cash_registers FOR ALL USING (true);

-- Add cash_register_id to Transactions
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS cash_register_id UUID REFERENCES cash_registers(id);
