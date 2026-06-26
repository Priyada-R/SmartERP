const express = require('express');
const router = express.Router();
const supabase = require('../db');

// Get all stock items for a company
router.get('/', async (req, res) => {
  const { companyId } = req.query;
  if (!companyId) {
    return res.status(400).json({ error: 'companyId is required' });
  }
  try {
    const { data, error } = await supabase
      .from('stock_items')
      .select('*')
      .eq('company_id', companyId)
      .order('name', { ascending: true });
    
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new stock item
router.post('/', async (req, res) => {
  const { company_id, name, unit, opening_qty, opening_rate } = req.body;
  if (!company_id || !name) {
    return res.status(400).json({ error: 'company_id and name are required' });
  }
  const qty = parseFloat(opening_qty || 0);
  const rate = parseFloat(opening_rate || 0);
  const val = qty * rate;

  try {
    const { data, error } = await supabase
      .from('stock_items')
      .insert([{ 
        company_id, 
        name, 
        unit: unit || 'pcs', 
        opening_qty: qty,
        opening_rate: rate,
        opening_value: val,
        current_qty: qty // initialize current_qty to opening_qty
      }])
      .select()
      .single();
    
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a stock item
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, unit, opening_qty, opening_rate } = req.body;
  try {
    const { data: oldItem, error: fetchError } = await supabase
      .from('stock_items')
      .select('*')
      .eq('id', id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!oldItem) return res.status(404).json({ error: 'Stock item not found' });

    const qty = parseFloat(opening_qty || 0);
    const rate = parseFloat(opening_rate || 0);
    const val = qty * rate;

    // Calculate new current qty by adjusting the difference in opening qty
    const diffQty = qty - parseFloat(oldItem.opening_qty);
    const newCurrentQty = parseFloat(oldItem.current_qty) + diffQty;

    const { data, error } = await supabase
      .from('stock_items')
      .update({
        name,
        unit: unit || 'pcs',
        opening_qty: qty,
        opening_rate: rate,
        opening_value: val,
        current_qty: newCurrentQty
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

// Delete a stock item
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('stock_items')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    res.json({ message: 'Stock item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
