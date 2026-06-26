const express = require('express');
const router = express.Router();
const supabase = require('../db');

// Get all companies (can filter by user_id if needed)
router.get('/', async (req, res) => {
  const { userId } = req.query;
  try {
    let query = supabase.from('companies').select('*');
    if (userId) {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new company
router.post('/', async (req, res) => {
  const { name, address, gstin, userId } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Company name is required' });
  }
  try {
    const { data, error } = await supabase
      .from('companies')
      .insert([{ name, address, gstin, user_id: userId }])
      .select()
      .single();
    
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Error creating company:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
