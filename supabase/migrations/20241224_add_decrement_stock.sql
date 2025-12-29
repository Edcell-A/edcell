-- Create decrement_stock RPC function
CREATE OR REPLACE FUNCTION decrement_stock(p_id UUID, q INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE products
  set stock_quantity = stock_quantity - q
  WHERE id = p_id;
END;
$$;
