const express = require('express');
const router = express.Router();
const supabase = require('../db');

// Get all vouchers for a company (with optional search/filter by voucher_type)
router.get('/', async (req, res) => {
  const { companyId, type } = req.query;
  if (!companyId) {
    return res.status(400).json({ error: 'companyId is required' });
  }
  try {
    let query = supabase
      .from('vouchers')
      .select('*, party_ledger:ledgers(id, name, group_name)')
      .eq('company_id', companyId);
    
    if (type) {
      query = query.eq('voucher_type', type);
    }
    
    const { data: vouchers, error } = await query.order('date', { ascending: false });
    if (error) throw error;

    // Fetch items for these vouchers
    if (vouchers && vouchers.length > 0) {
      const voucherIds = vouchers.map(v => v.id);
      const { data: items, error: itemsError } = await supabase
        .from('voucher_items')
        .select('*, stock_item:stock_items(id, name, unit)')
        .in('voucher_id', voucherIds);
      
      if (itemsError) throw itemsError;

      // Group items by voucher_id
      const vouchersWithItems = vouchers.map(v => {
        return {
          ...v,
          items: items.filter(item => item.voucher_id === v.id)
        };
      });
      return res.json(vouchersWithItems);
    }

    res.json(vouchers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new voucher (Sales, Purchase, Payment, Receipt)
router.post('/', async (req, res) => {
  const { company_id, voucher_type, voucher_number, date, party_ledger_id, amount, narration, items } = req.body;
  if (!company_id || !voucher_type || !voucher_number || !party_ledger_id || amount === undefined) {
    return res.status(400).json({ error: 'Missing required voucher fields' });
  }

  try {
    // 1. Insert Voucher
    const { data: voucher, error: vError } = await supabase
      .from('vouchers')
      .insert([{
        company_id,
        voucher_type,
        voucher_number,
        date: date || new Date().toISOString().split('T')[0],
        party_ledger_id,
        amount: parseFloat(amount),
        narration
      }])
      .select()
      .single();
    
    if (vError) throw vError;

    // 2. Insert items and stock transactions if items exist (typically for SALES/PURCHASE)
    if (items && Array.isArray(items) && items.length > 0) {
      const itemsToInsert = items.map(item => ({
        voucher_id: voucher.id,
        stock_item_id: item.stock_item_id,
        quantity: parseFloat(item.quantity),
        rate: parseFloat(item.rate)
      }));

      const { error: itemsError } = await supabase
        .from('voucher_items')
        .insert(itemsToInsert);
      
      if (itemsError) {
        // Rollback: delete the voucher
        await supabase.from('vouchers').delete().eq('id', voucher.id);
        throw itemsError;
      }

      // Create stock transactions for inventory updates
      const txsToInsert = items.map(item => ({
        company_id,
        stock_item_id: item.stock_item_id,
        voucher_id: voucher.id,
        transaction_type: voucher_type === 'SALES' ? 'OUT' : 'IN',
        quantity: parseFloat(item.quantity),
        rate: parseFloat(item.rate),
        date: date || new Date().toISOString().split('T')[0]
      }));

      const { error: txError } = await supabase
        .from('stock_transactions')
        .insert(txsToInsert);
      
      if (txError) {
        // Rollback: delete the voucher
        await supabase.from('vouchers').delete().eq('id', voucher.id);
        throw txError;
      }
    }

    // Return the created voucher with status 201
    res.status(201).json(voucher);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a voucher (will cascade delete items and stock transactions, triggering qty and ledger balance reverts)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('vouchers')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    res.json({ message: 'Voucher deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
