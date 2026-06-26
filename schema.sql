-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. COMPANIES TABLE
CREATE TABLE IF NOT EXISTS companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    gstin TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID -- Links to Supabase auth.users if auth is used, or can be managed via API
);

-- 2. LEDGERS TABLE (Accounts like Customers, Suppliers, Cash, Bank, Sales, Purchase)
CREATE TABLE IF NOT EXISTS ledgers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    group_name TEXT NOT NULL, -- e.g., 'Sundry Debtors', 'Sundry Creditors', 'Bank Accounts', 'Cash-in-hand', 'Sales Accounts', 'Purchase Accounts'
    opening_balance NUMERIC(15, 2) DEFAULT 0.00 NOT NULL, -- positive for Debit, negative for Credit
    current_balance NUMERIC(15, 2) DEFAULT 0.00 NOT NULL,
    email TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 3. STOCK ITEMS TABLE (Inventory Items)
CREATE TABLE IF NOT EXISTS stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    unit TEXT DEFAULT 'pcs' NOT NULL, -- pcs, box, kg, etc.
    opening_qty NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    opening_rate NUMERIC(15, 2) DEFAULT 0.00 NOT NULL,
    opening_value NUMERIC(15, 2) DEFAULT 0.00 NOT NULL,
    current_qty NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 4. VOUCHERS TABLE (Sales, Purchase, Payment, Receipt, etc.)
CREATE TABLE IF NOT EXISTS vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    voucher_type TEXT NOT NULL, -- 'SALES', 'PURCHASE', 'PAYMENT', 'RECEIPT'
    voucher_number TEXT NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    party_ledger_id UUID REFERENCES ledgers(id) NOT NULL, -- Accounts Debited/Credited
    amount NUMERIC(15, 2) DEFAULT 0.00 NOT NULL,
    narration TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, voucher_type, voucher_number)
);

-- 5. VOUCHER ITEMS TABLE (For Sales and Purchase inventory lines)
CREATE TABLE IF NOT EXISTS voucher_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id UUID REFERENCES vouchers(id) ON DELETE CASCADE NOT NULL,
    stock_item_id UUID REFERENCES stock_items(id) NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL,
    rate NUMERIC(15, 2) NOT NULL,
    amount NUMERIC(15, 2) GENERATED ALWAYS AS (quantity * rate) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. STOCK TRANSACTIONS TABLE (Double-entry log for inventory movement)
CREATE TABLE IF NOT EXISTS stock_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
    stock_item_id UUID REFERENCES stock_items(id) ON DELETE CASCADE NOT NULL,
    voucher_id UUID REFERENCES vouchers(id) ON DELETE CASCADE NOT NULL,
    transaction_type TEXT NOT NULL, -- 'IN' (for Purchase), 'OUT' (for Sales)
    quantity NUMERIC(12, 2) NOT NULL,
    rate NUMERIC(15, 2) NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_ledgers_company ON ledgers(company_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_company ON stock_items(company_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_company ON vouchers(company_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_date ON vouchers(date);
CREATE INDEX IF NOT EXISTS idx_voucher_items_voucher ON voucher_items(voucher_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_item ON stock_transactions(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_company ON stock_transactions(company_id);

-- 8. TRIGGER FOR AUTO-UPDATING CURRENT BALANCES
-- This updates ledgers and stock item quantities when transactions occur.
-- Note: In a fully custom setup, we can run this updates via SQL triggers or application logic.
-- Having triggers guarantees database-level integrity.

-- Trigger for Stock Transactions -> Updating Stock Items Current Qty
CREATE OR REPLACE FUNCTION update_stock_item_qty()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        UPDATE stock_items 
        SET current_qty = current_qty + (CASE WHEN NEW.transaction_type = 'IN' THEN NEW.quantity ELSE -NEW.quantity END)
        WHERE id = NEW.stock_item_id;
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE stock_items 
        SET current_qty = current_qty - (CASE WHEN OLD.transaction_type = 'IN' THEN OLD.quantity ELSE -OLD.quantity END)
        WHERE id = OLD.stock_item_id;
    ELSIF (TG_OP = 'UPDATE') THEN
        -- Revert old values
        UPDATE stock_items 
        SET current_qty = current_qty - (CASE WHEN OLD.transaction_type = 'IN' THEN OLD.quantity ELSE -OLD.quantity END)
        WHERE id = OLD.stock_item_id;
        -- Apply new values
        UPDATE stock_items 
        SET current_qty = current_qty + (CASE WHEN NEW.transaction_type = 'IN' THEN NEW.quantity ELSE -NEW.quantity END)
        WHERE id = NEW.stock_item_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_stock_qty ON stock_transactions;
CREATE TRIGGER trg_update_stock_qty
AFTER INSERT OR UPDATE OR DELETE ON stock_transactions
FOR EACH ROW EXECUTE FUNCTION update_stock_item_qty();


-- Trigger for Voucher -> Updating Ledger Current Balances
-- For simplicity in a basic ERP:
-- - SALES vouchers DEBIT the Party (increase Sundry Debtors balance)
-- - PURCHASE vouchers CREDIT the Party (decrease/increase Sundry Creditors balance depending on sign representation)
-- Let's represent: Debit = positive, Credit = negative.
-- SALES: Party Ledger is debited (Party balance increases). Sales Ledger is credited.
-- PURCHASE: Party Ledger is credited (Party balance decreases/becomes negative). Purchase Ledger is debited.
-- PAYMENT: Party Ledger is debited (increases / reduces liability). Cash/Bank is credited.
-- RECEIPT: Party Ledger is credited. Cash/Bank is debited.
CREATE OR REPLACE FUNCTION update_ledger_balance()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        -- Adjust party ledger balance
        IF NEW.voucher_type = 'SALES' OR NEW.voucher_type = 'PAYMENT' THEN
            -- Debit party (increases balance)
            UPDATE ledgers SET current_balance = current_balance + NEW.amount WHERE id = NEW.party_ledger_id;
        ELSIF NEW.voucher_type = 'PURCHASE' OR NEW.voucher_type = 'RECEIPT' THEN
            -- Credit party (decreases balance)
            UPDATE ledgers SET current_balance = current_balance - NEW.amount WHERE id = NEW.party_ledger_id;
        END IF;
    ELSIF (TG_OP = 'DELETE') THEN
        -- Revert balance change
        IF OLD.voucher_type = 'SALES' OR OLD.voucher_type = 'PAYMENT' THEN
            UPDATE ledgers SET current_balance = current_balance - OLD.amount WHERE id = OLD.party_ledger_id;
        ELSIF OLD.voucher_type = 'PURCHASE' OR OLD.voucher_type = 'RECEIPT' THEN
            UPDATE ledgers SET current_balance = current_balance + OLD.amount WHERE id = OLD.party_ledger_id;
        END IF;
    ELSIF (TG_OP = 'UPDATE') THEN
        -- Revert old balance
        IF OLD.voucher_type = 'SALES' OR OLD.voucher_type = 'PAYMENT' THEN
            UPDATE ledgers SET current_balance = current_balance - OLD.amount WHERE id = OLD.party_ledger_id;
        ELSIF OLD.voucher_type = 'PURCHASE' OR OLD.voucher_type = 'RECEIPT' THEN
            UPDATE ledgers SET current_balance = current_balance + OLD.amount WHERE id = OLD.party_ledger_id;
        END IF;
        -- Apply new balance
        IF NEW.voucher_type = 'SALES' OR NEW.voucher_type = 'PAYMENT' THEN
            UPDATE ledgers SET current_balance = current_balance + NEW.amount WHERE id = NEW.party_ledger_id;
        ELSIF NEW.voucher_type = 'PURCHASE' OR NEW.voucher_type = 'RECEIPT' THEN
            UPDATE ledgers SET current_balance = current_balance - NEW.amount WHERE id = NEW.party_ledger_id;
        END IF;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_ledger_balance ON vouchers;
CREATE TRIGGER trg_update_ledger_balance
AFTER INSERT OR UPDATE OR DELETE ON vouchers
FOR EACH ROW EXECUTE FUNCTION update_ledger_balance();

-- Disable RLS for development ease
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE ledgers DISABLE ROW LEVEL SECURITY;
ALTER TABLE stock_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers DISABLE ROW LEVEL SECURITY;
ALTER TABLE voucher_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transactions DISABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow all" ON companies;
DROP POLICY IF EXISTS "Allow all" ON ledgers;
DROP POLICY IF EXISTS "Allow all" ON stock_items;
DROP POLICY IF EXISTS "Allow all" ON vouchers;
DROP POLICY IF EXISTS "Allow all" ON voucher_items;
DROP POLICY IF EXISTS "Allow all" ON stock_transactions;

-- Create open policies as a secondary fallback
CREATE POLICY "Allow all" ON companies FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON ledgers FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON stock_items FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON vouchers FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON voucher_items FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON stock_transactions FOR ALL TO public USING (true) WITH CHECK (true);
