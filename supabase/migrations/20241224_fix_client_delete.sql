-- Drop existing constraint
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_client_id_fkey;

-- Re-add constraint with ON DELETE SET NULL
ALTER TABLE transactions 
  ADD CONSTRAINT transactions_client_id_fkey 
  FOREIGN KEY (client_id) 
  REFERENCES clients(id) 
  ON DELETE SET NULL;
