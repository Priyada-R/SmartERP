const express = require('express');
const cors = require('cors');
require('dotenv').config();

const companiesRouter = require('./routes/companies');
const ledgersRouter = require('./routes/ledgers');
const stockItemsRouter = require('./routes/stock_items');
const vouchersRouter = require('./routes/vouchers');
const stockRouter = require('./routes/stock');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // In production, replace with specific origins
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Routes
app.use('/api/companies', companiesRouter);
app.use('/api/ledgers', ledgersRouter);
app.use('/api/stock-items', stockItemsRouter);
app.use('/api/vouchers', vouchersRouter);
app.use('/api/stock', stockRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err.stack);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`SSKD ERP backend server running on port ${PORT}`);
  });
}

module.exports = app;
