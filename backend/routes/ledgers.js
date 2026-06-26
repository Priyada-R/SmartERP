const express = require('express');
const router = express.Router();
const supabase = require('../db');

// Get all ledgers for a company
router.get('/', async (req, res) => {
  const { companyId } = req.query;
  if (!companyId) {
    return res.status(400).json({ error: 'companyId is required' });
  }
  try {
    const { data, error } = await supabase
      .from('ledgers')
      .select('*')
      .eq('company_id', companyId)
      .order('name', { ascending: true });
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new ledger
router.post('/', async (req, res) => {
  const { company_id, name, group_name, opening_balance, email, phone } = req.body;
  if (!company_id || !name || !group_name) {
    return res.status(400).json({ error: 'company_id, name, and group_name are required' });
  }
  try {
    const { data, error } = await supabase
      .from('ledgers')
      .insert([{ 
        company_id, 
        name, 
        group_name, 
        opening_balance: parseFloat(opening_balance || 0), 
        current_balance: parseFloat(opening_balance || 0), // initialize current_balance to opening_balance
        email, 
        phone 
      }])
      .select()
      .single();
    
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a ledger
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, group_name, opening_balance, email, phone } = req.body;
  try {
    const { data: oldLedger, error: fetchError } = await supabase
      .from('ledgers')
      .select('*')
      .eq('id', id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!oldLedger) return res.status(404).json({ error: 'Ledger not found' });

    // Calculate new current balance by adjusting the difference in opening balance
    const diffOpening = parseFloat(opening_balance || 0) - parseFloat(oldLedger.opening_balance);
    const newCurrentBalance = parseFloat(oldLedger.current_balance) + diffOpening;

    const { data, error } = await supabase
      .from('ledgers')
      .update({
        name,
        group_name,
        opening_balance: parseFloat(opening_balance || 0),
        current_balance: newCurrentBalance,
        email,
        phone
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a ledger
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('ledgers')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    res.json({ message: 'Ledger deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
