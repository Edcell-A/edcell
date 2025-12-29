-- Create Clients Table
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  cpf TEXT,
  address TEXT,
  notes TEXT,
  birth_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create Products/Inventory Table
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT, -- 'variedades', 'peca', 'capinha', 'pelicula', 'eletronico'
  brand TEXT,
  model TEXT, -- 'iPhone 11', 'Samsung A54'
  color TEXT,
  cost_price DECIMAL(10,2) DEFAULT 0,
  sell_price DECIMAL(10,2) DEFAULT 0,
  stock_quantity INTEGER DEFAULT 0,
  min_stock_alert INTEGER DEFAULT 5,
  barcode TEXT,
  -- Device specific fields
  is_device BOOLEAN DEFAULT false,
  imei TEXT,
  condition TEXT, -- 'Novo', 'Seminovo', 'Vitrine', 'Defeito'
  battery_health TEXT,
  capacity TEXT, -- '128GB', '256GB'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create Service Orders (OS) Table
CREATE TABLE IF NOT EXISTS service_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  device_brand TEXT,
  device_model TEXT,
  device_imei TEXT,
  device_password TEXT,
  problem_description TEXT, -- Defeito relatado
  technical_report TEXT, -- Laudo técnico
  solution_applied TEXT,
  status TEXT DEFAULT 'orcamento', -- 'orcamento', 'aguardando_peca', 'em_manutencao', 'pronto', 'entregue'
  labor_cost DECIMAL(10,2) DEFAULT 0, -- Mão de obra
  parts_cost DECIMAL(10,2) DEFAULT 0, -- Custo peças
  total_price DECIMAL(10,2) DEFAULT 0,
  entry_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  exit_date TIMESTAMP WITH TIME ZONE,
  warranty_days INTEGER DEFAULT 90,
  checklist JSONB, -- Stores structure like { "screen_scratched": true, "turns_on": false }
  photos TEXT[] DEFAULT '{}' -- Array of photo URLs
);

-- Create OS Items (Parts used in OS)
CREATE TABLE IF NOT EXISTS os_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  os_id UUID REFERENCES service_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  quantity INTEGER DEFAULT 1,
  unit_price DECIMAL(10,2), -- Price at the moment of addition
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create Transactions (For POS and DRE)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL, -- 'income' (receita), 'expense' (despesa)
  category TEXT, -- 'venda_balcao', 'servico_os', 'aluguel', 'fornecedor', 'energia'
  description TEXT,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT, -- 'pix', 'dinheiro', 'cartao_credito', 'cartao_debito'
  installments INTEGER DEFAULT 1,
  status TEXT DEFAULT 'paid', -- 'paid' (pago), 'pending' (pendente - a pagar/receber)
  due_date TIMESTAMP WITH TIME ZONE, -- Data de vencimento (para contas)
  paid_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()), -- Data do pagamento
  os_id UUID REFERENCES service_orders(id), -- If related to an OS
  client_id UUID REFERENCES clients(id), -- Linked client
  discount_amount DECIMAL(10,2) DEFAULT 0, -- New
  coupon_code TEXT, -- New
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS Policies (Enable for security if needed, currently leaving open for Anon as getting started)
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Create Coupons Table
CREATE TABLE IF NOT EXISTS coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL, -- 'percentage' or 'fixed'
  discount_value DECIMAL(10,2) NOT NULL,
  active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Note: User needs to manually alter 'transactions' table if it already exists
-- ALTER TABLE transactions ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;
-- ALTER TABLE transactions ADD COLUMN IF NOT EXISTS coupon_code TEXT;

-- RLS Policies (Enable for security if needed, currently leaving open for Anon as getting started)
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY; -- New

CREATE POLICY "Enable all access for anon" ON clients FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON products FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON service_orders FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON transactions FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON os_items FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON categories FOR ALL USING (true);
CREATE POLICY "Enable all access for anon" ON coupons FOR ALL USING (true);

-- Seed Data (Optional, but good for testing)
INSERT INTO categories (name) VALUES 
('Variedades'), 
('Peça de Reposição'), 
('Capinha'), 
('Película'), 
('Eletrônico')
ON CONFLICT (name) DO NOTHING;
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

-- Add paid_amount for Debt Management
-- Fix Client Deletion (Set Null on Delete)
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_client_id_fkey;
ALTER TABLE transactions ADD CONSTRAINT transactions_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL;

-- Add cost_amount for Profit Calculation
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS cost_amount DECIMAL(10,2) DEFAULT 0;
