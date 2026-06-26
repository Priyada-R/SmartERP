const express = require('express');
const router = express.Router();
const supabase = require('../db');

// Get stock summary for a company
router.get('/summary', async (req, res) => {
  const { companyId } = req.query;
  if (!companyId) {
    return res.status(400).json({ error: 'companyId is required' });
  }

  try {
    // 1. Fetch all stock items
    const { data: items, error: itemsError } = await supabase
      .from('stock_items')
      .select('*')
      .eq('company_id', companyId);
    
    if (itemsError) throw itemsError;

    // 2. Fetch all transactions
    const { data: txs, error: txError } = await supabase
      .from('stock_transactions')
      .select('*')
      .eq('company_id', companyId);
    
    if (txError) throw txError;

    // 3. Compute summary for each item
    const summary = items.map(item => {
      const itemTxs = txs.filter(tx => tx.stock_item_id === item.id);
      
      let inwardsQty = 0;
      let inwardsVal = 0;
      let outwardsQty = 0;
      let outwardsVal = 0;

      itemTxs.forEach(tx => {
        const qty = parseFloat(tx.quantity);
        const rate = parseFloat(tx.rate);
        const val = qty * rate;

        if (tx.transaction_type === 'IN') {
          inwardsQty += qty;
          inwardsVal += val;
        } else {
          outwardsQty += qty;
          outwardsVal += val;
        }
      });

      const totalQtyIn = parseFloat(item.opening_qty) + inwardsQty;
      const totalValIn = parseFloat(item.opening_value) + inwardsVal;
      
      const closingQty = totalQtyIn - outwardsQty;
      
      // Weighted average cost calculation
      const avgRate = totalQtyIn > 0 ? totalValIn / totalQtyIn : parseFloat(item.opening_rate);
      const closingValue = closingQty * avgRate;

      return {
        id: item.id,
        name: item.name,
        unit: item.unit,
        opening_qty: parseFloat(item.opening_qty),
        opening_rate: parseFloat(item.opening_rate),
        opening_value: parseFloat(item.opening_value),
        inwards_qty: inwardsQty,
        inwards_val: inwardsVal,
        outwards_qty: outwardsQty,
        outwards_val: outwardsVal,
        closing_qty: closingQty,
        closing_rate: avgRate,
        closing_value: closingValue
      };
    });

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get general dashboard financial summary (Profit & Loss/Trial Balance stats)
router.get('/financials', async (req, res) => {
  const { companyId } = req.query;
  if (!companyId) {
    return res.status(400).json({ error: 'companyId is required' });
  }

  try {
    // Get all ledgers with their current balances
    const { data: ledgers, error: ledgersError } = await supabase
      .from('ledgers')
      .select('*')
      .eq('company_id', companyId);
    
    if (ledgersError) throw ledgersError;

    // Get all vouchers to calculate totals
    const { data: vouchers, error: vouchersError } = await supabase
      .from('vouchers')
      .select('*')
      .eq('company_id', companyId);
    
    if (vouchersError) throw vouchersError;

    // Calculate basic totals
    let totalSales = 0;
    let totalPurchases = 0;
    let totalReceivables = 0; // Debtors balance
    let totalPayables = 0;    // Creditors balance
    let cashBalance = 0;
    let bankBalance = 0;

    vouchers.forEach(v => {
      const amt = parseFloat(v.amount);
      if (v.voucher_type === 'SALES') totalSales += amt;
      if (v.voucher_type === 'PURCHASE') totalPurchases += amt;
    });

    ledgers.forEach(l => {
      const bal = parseFloat(l.current_balance);
      if (l.group_name === 'Sundry Debtors') {
        totalReceivables += bal;
      } else if (l.group_name === 'Sundry Creditors') {
        // Creditors are negative credit balances, let's represent absolute liability
        totalPayables += Math.abs(bal);
      } else if (l.group_name === 'Cash-in-hand') {
        cashBalance += bal;
      } else if (l.group_name === 'Bank Accounts') {
        bankBalance += bal;
      }
    });

    res.json({
      sales: totalSales,
      purchases: totalPurchases,
      receivables: totalReceivables,
      payables: totalPayables,
      cash: cashBalance,
      bank: bankBalance,
      netProfit: totalSales - totalPurchases
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
