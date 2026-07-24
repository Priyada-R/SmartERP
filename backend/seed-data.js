const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Supabase environment variables are missing! Make sure backend/.env has SUPABASE_URL and SUPABASE_KEY.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function seed() {
  console.log("Starting database seeding process...");

  try {
    // 1. Create a Company
    console.log("Creating Company...");
    const { data: companyData, error: companyErr } = await supabase
      .from('companies')
      .insert({
        name: 'SmartERP Technologies Pvt Ltd',
        address: '123 Tech Park, Silicon Valley, Bengaluru'
      })
      .select()
      .single();

    if (companyErr) throw companyErr;
    const companyId = companyData.id;
    console.log(`Company created successfully! ID: ${companyId}`);

    // 2. Create Ledgers
    console.log("Creating Ledgers...");
    const ledgersToInsert = [
      { company_id: companyId, name: 'Priyada Sales Corp', group_name: 'Sundry Debtors', opening_balance: 50000, current_balance: 50000 },
      { company_id: companyId, name: 'Nandini Traders', group_name: 'Sundry Debtors', opening_balance: 15000, current_balance: 15000 },
      { company_id: companyId, name: 'Acme Distributor Hub', group_name: 'Sundry Creditors', opening_balance: -30000, current_balance: -30000 },
      { company_id: companyId, name: 'Galaxy Wholesalers', group_name: 'Sundry Creditors', opening_balance: -12000, current_balance: -12000 },
      { company_id: companyId, name: 'HDFC Bank A/c', group_name: 'Bank Accounts', opening_balance: 250000, current_balance: 250000 },
      { company_id: companyId, name: 'Cash A/c', group_name: 'Cash-in-hand', opening_balance: 10000, current_balance: 10000 },
      { company_id: companyId, name: 'Sales A/c', group_name: 'Sales Accounts', opening_balance: 0, current_balance: 0 },
      { company_id: companyId, name: 'Purchase A/c', group_name: 'Purchase Accounts', opening_balance: 0, current_balance: 0 }
    ];

    const { data: ledgerData, error: ledgerErr } = await supabase
      .from('ledgers')
      .insert(ledgersToInsert)
      .select();

    if (ledgerErr) throw ledgerErr;
    console.log("Ledgers created successfully!");

    // Helper to find ledger IDs
    const getLedgerId = (name) => ledgerData.find(l => l.name === name).id;

    // 3. Create Stock Items
    console.log("Creating Stock Items...");
    const itemsToInsert = [
      { company_id: companyId, name: 'MacBook Pro M3', unit: 'pcs', opening_qty: 10, opening_rate: 120000, opening_value: 1200000, current_qty: 10 },
      { company_id: companyId, name: 'iPhone 15 Pro Max', unit: 'pcs', opening_qty: 25, opening_rate: 95000, opening_value: 2375000, current_qty: 25 },
      { company_id: companyId, name: 'Logitech MX Master 3S', unit: 'pcs', opening_qty: 50, opening_rate: 8500, opening_value: 425000, current_qty: 50 }
    ];

    const { data: itemData, error: itemErr } = await supabase
      .from('stock_items')
      .insert(itemsToInsert)
      .select();

    if (itemErr) throw itemErr;
    console.log("Stock items created successfully!");

    const getItem = (name) => itemData.find(i => i.name === name);

    // 4. Create Vouchers (Sales & Purchase)
    console.log("Creating Vouchers...");
    
    const macbookItem = getItem('MacBook Pro M3');
    const logitechItem = getItem('Logitech MX Master 3S');

    // Purchase Voucher: Buying 5 additional MacBooks from Acme
    const purchaseVch = {
      company_id: companyId,
      voucher_type: 'PURCHASE',
      voucher_number: 'PUR-0001',
      date: '2026-07-01',
      party_ledger_id: getLedgerId('Acme Distributor Hub'),
      amount: 600000,
      narration: 'Being MacBooks purchased from Acme Distributor Hub'
    };

    const { data: vchData1, error: vchErr1 } = await supabase
      .from('vouchers')
      .insert(purchaseVch)
      .select()
      .single();

    if (vchErr1) throw vchErr1;

    // Purchase Voucher Item Link
    await supabase.from('voucher_items').insert({
      voucher_id: vchData1.id,
      stock_item_id: macbookItem.id,
      quantity: 5,
      rate: 120000,
      amount: 600000
    });

    // Stock transaction for purchase
    await supabase.from('stock_transactions').insert({
      company_id: companyId,
      stock_item_id: macbookItem.id,
      voucher_id: vchData1.id,
      transaction_type: 'IN',
      quantity: 5,
      rate: 120000,
      amount: 600000,
      date: '2026-07-01'
    });

    // Sales Voucher: Selling 2 MacBooks and 1 Logitech mouse to Priyada Sales Corp
    const salesVch = {
      company_id: companyId,
      voucher_type: 'SALES',
      voucher_number: 'SAL-0001',
      date: '2026-07-02',
      party_ledger_id: getLedgerId('Priyada Sales Corp'),
      amount: 250000,
      narration: 'Being goods sold to Priyada Sales Corp'
    };

    const { data: vchData2, error: vchErr2 } = await supabase
      .from('vouchers')
      .insert(salesVch)
      .select()
      .single();

    if (vchErr2) throw vchErr2;

    // Sales items links
    await supabase.from('voucher_items').insert([
      { voucher_id: vchData2.id, stock_item_id: macbookItem.id, quantity: 2, rate: 120000, amount: 240000 },
      { voucher_id: vchData2.id, stock_item_id: logitechItem.id, quantity: 1, rate: 10000, amount: 10000 }
    ]);

    // Stock transactions for sales
    await supabase.from('stock_transactions').insert([
      { company_id: companyId, stock_item_id: macbookItem.id, voucher_id: vchData2.id, transaction_type: 'OUT', quantity: 2, rate: 120000, amount: 240000, date: '2026-07-02' },
      { company_id: companyId, stock_item_id: logitechItem.id, voucher_id: vchData2.id, transaction_type: 'OUT', quantity: 1, rate: 10000, amount: 10000, date: '2026-07-02' }
    ]);

    console.log("Vouchers and transactions seeded successfully!");
    console.log("Database successfully seeded with sample accounting data!");

  } catch (err) {
    console.error("Error during seeding process:", err);
  }
}

seed();
