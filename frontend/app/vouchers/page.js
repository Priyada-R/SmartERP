'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { 
  Plus, Trash2, Save, ShoppingCart, ShoppingBag, 
  User, Calendar, FileSpreadsheet, CheckCircle
} from 'lucide-react';
import useKeyboardShortcuts from '../../components/keyboard/useKeyboardShortcuts';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function VouchersPage() {
  const router = useRouter();
  const [voucherType, setVoucherType] = useState('SALES'); // 'SALES' or 'PURCHASE'
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [voucherNumber, setVoucherNumber] = useState('');
  const [partyLedgerId, setPartyLedgerId] = useState('');
  const [narration, setNarration] = useState('');
  
  // Ledgers and Stock Items for selects
  const [partyLedgers, setPartyLedgers] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Rows of items in the voucher
  const [rows, setRows] = useState([
    { stock_item_id: '', quantity: 1, rate: 0 }
  ]);

  // Listen to command palette change events
  useEffect(() => {
    const handleTypeChange = (e) => {
      if (e.detail) setVoucherType(e.detail);
    };
    window.addEventListener('changeVoucherType', handleTypeChange);
    return () => {
      window.removeEventListener('changeVoucherType', handleTypeChange);
    };
  }, []);

  const loadData = async () => {
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId) return;

    setLoading(true);
    try {
      // 1. Fetch ledgers for selecting Party (Sundry Debtors or Sundry Creditors)
      const ledgersRes = await fetch(`${API_BASE}/api/ledgers?companyId=${activeCompanyId}`);
      if (ledgersRes.ok) {
        const ledgersData = await ledgersRes.json();
        const targetGroup = voucherType === 'SALES' ? 'Sundry Debtors' : 'Sundry Creditors';
        const filtered = ledgersData.filter(l => l.group_name === targetGroup);
        setPartyLedgers(filtered);
        if (filtered.length > 0) {
          setPartyLedgerId(filtered[0].id);
        } else {
          setPartyLedgerId('');
        }
      }

      // 2. Fetch stock items
      const stockRes = await fetch(`${API_BASE}/api/stock-items?companyId=${activeCompanyId}`);
      if (stockRes.ok) {
        const stockData = await stockRes.json();
        setStockItems(stockData);
      }

      // 3. Generate auto voucher number
      const vchRes = await fetch(`${API_BASE}/api/vouchers?companyId=${activeCompanyId}&type=${voucherType}`);
      if (vchRes.ok) {
        const vouchers = await vchRes.json();
        const nextNum = vouchers.length + 1;
        setVoucherNumber(`${voucherType.substring(0, 3)}-${String(nextNum).padStart(4, '0')}`);
      }
    } catch (err) {
      console.error('Error loading voucher assets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Listen to company change
    window.addEventListener('companyChanged', loadData);
    return () => {
      window.removeEventListener('companyChanged', loadData);
    };
  }, [voucherType]);

  const handleAddRow = () => {
    setRows([...rows, { stock_item_id: '', quantity: 1, rate: 0 }]);
  };

  const handleRemoveRow = (index) => {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== index));
  };

  const handleRowChange = (index, field, value) => {
    const newRows = [...rows];
    newRows[index][field] = value;
    
    // Auto-populate default rate if stock item is selected and rate is 0
    if (field === 'stock_item_id') {
      const selectedItem = stockItems.find(item => item.id === value);
      if (selectedItem) {
        newRows[index].rate = parseFloat(selectedItem.opening_rate || 0);
      }
    }
    
    setRows(newRows);
  };

  const calculateTotal = () => {
    return rows.reduce((sum, row) => sum + (parseFloat(row.quantity || 0) * parseFloat(row.rate || 0)), 0);
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setMessage({ text: '', type: '' });

    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId) return;

    if (!partyLedgerId) {
      setMessage({ text: 'Please select a Party Account Ledger. You may need to create one first.', type: 'error' });
      return;
    }

    const validRows = rows.filter(r => r.stock_item_id);
    if (validRows.length === 0) {
      setMessage({ text: 'Please add at least one stock item line to post the voucher.', type: 'error' });
      return;
    }

    setSubmitLoading(true);
    try {
      const totalAmount = calculateTotal();
      const res = await fetch(`${API_BASE}/api/vouchers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: activeCompanyId,
          voucher_type: voucherType,
          voucher_number: voucherNumber,
          date,
          party_ledger_id: partyLedgerId,
          amount: totalAmount,
          narration,
          items: validRows
        })
      });

      if (res.ok) {
        setMessage({ text: `Voucher ${voucherNumber} posted successfully! Balance and stock balances updated.`, type: 'success' });
        setNarration('');
        setRows([{ stock_item_id: '', quantity: 1, rate: 0 }]);
        loadData();
      } else {
        const err = await res.json();
        setMessage({ text: err.error || 'Failed to post voucher. Please try again.', type: 'error' });
      }
    } catch (err) {
      setMessage({ text: 'Network error connecting to backend.', type: 'error' });
    } finally {
      setSubmitLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount || 0);
  };

  // Register Voucher Hotkeys
  useKeyboardShortcuts([
    {
      id: 'voucher-swap-sales',
      shortcut: 'F8',
      description: 'Switch to Sales Voucher',
      context: 'VOUCHER',
      handler: () => {
        setVoucherType('SALES');
      }
    },
    {
      id: 'voucher-swap-purchase',
      shortcut: 'F9',
      description: 'Switch to Purchase Voucher',
      context: 'VOUCHER',
      handler: () => {
        setVoucherType('PURCHASE');
      }
    },
    {
      id: 'voucher-post-form',
      shortcut: 'Ctrl+Enter',
      description: 'Save & Post Voucher',
      context: 'VOUCHER',
      handler: () => {
        handleSubmit();
      }
    },
    {
      id: 'voucher-add-row',
      shortcut: 'Alt+A',
      description: 'Add Particular Row',
      context: 'VOUCHER',
      handler: () => {
        handleAddRow();
      }
    },
    {
      id: 'voucher-cancel',
      shortcut: 'Esc',
      description: 'Cancel and return to Dashboard',
      context: 'VOUCHER',
      handler: () => {
        router.push('/dashboard');
      }
    }
  ], [voucherType, partyLedgerId, rows, narration]);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transaction Voucher Entry</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create sales invoices and purchase receipts. (Press <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-xs text-slate-600 dark:text-slate-400">F8</kbd> for Sales, <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-xs text-slate-600 dark:text-slate-400">F9</kbd> for Purchase, <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-xs text-slate-600 dark:text-slate-400">Ctrl+Enter</kbd> to save)
          </p>
        </div>

        {/* Voucher Type Tabs */}
        <div className="flex bg-slate-200/50 dark:bg-slate-900/50 p-1.5 rounded-2xl w-fit gap-2 border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setVoucherType('SALES')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              voucherType === 'SALES' 
                ? 'bg-white dark:bg-slate-950 shadow-sm text-emerald-600 dark:text-emerald-400 font-bold' 
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Sales Invoice (F8)
          </button>
          <button
            onClick={() => setVoucherType('PURCHASE')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              voucherType === 'PURCHASE' 
                ? 'bg-white dark:bg-slate-950 shadow-sm text-amber-500 dark:text-amber-400 font-bold' 
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Purchase Voucher (F9)
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-24">
            <div className="w-8 h-8 border-4 border-brand-light border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Voucher Header Info Card */}
            <div className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Voucher Number
                </label>
                <input
                  type="text"
                  required
                  value={voucherNumber}
                  onChange={(e) => setVoucherNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Date
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> 
                  {voucherType === 'SALES' ? 'Customer Account (Debit)' : 'Supplier Account (Credit)'} *
                </label>
                {partyLedgers.length > 0 ? (
                  <select
                    value={partyLedgerId}
                    onChange={(e) => setPartyLedgerId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm"
                  >
                    {partyLedgers.map(l => (
                      <option key={l.id} value={l.id}>
                        {l.name} (Bal: {formatCurrency(l.current_balance)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-sm text-rose-500 py-2.5 font-medium">
                    No accounts available in group. Create one first!
                  </div>
                )}
              </div>
            </div>

            {/* Voucher Items List Table */}
            <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden p-6 space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
                <FileSpreadsheet className="w-4 h-4 text-brand-light" />
                Particulars & Inventory Details
              </h3>

              <div className="space-y-3">
                {rows.map((row, index) => (
                  <div key={index} className="flex gap-4 items-center flex-wrap md:flex-nowrap">
                    <span className="text-xs font-semibold text-slate-400 w-6">{index + 1}</span>
                    
                    {/* Item selector */}
                    <div className="flex-1 min-w-[200px]">
                      <select
                        value={row.stock_item_id}
                        required
                        onChange={(e) => handleRowChange(index, 'stock_item_id', e.target.value)}
                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm"
                      >
                        <option value="">-- Select Inventory Item --</option>
                        {stockItems.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.name} (Stock: {item.current_qty} {item.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity */}
                    <div className="w-32">
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        placeholder="Quantity"
                        value={row.quantity}
                        onChange={(e) => handleRowChange(index, 'quantity', e.target.value)}
                        className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm text-center"
                      />
                    </div>

                    {/* Rate */}
                    <div className="w-36">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Rate (INR)"
                        value={row.rate}
                        onChange={(e) => handleRowChange(index, 'rate', e.target.value)}
                        // Tally feature: tab out on the last field adds a new row automatically
                        onKeyDown={(e) => {
                          if (e.key === 'Tab' && !e.shiftKey && index === rows.length - 1) {
                            e.preventDefault();
                            handleAddRow();
                            // small timeout to let next row focus
                            setTimeout(() => {
                              const selects = document.querySelectorAll('select');
                              const lastSelect = selects[selects.length - 1];
                              if (lastSelect) lastSelect.focus();
                            }, 50);
                          }
                        }}
                        className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm text-right"
                      />
                    </div>

                    {/* Amount */}
                    <div className="w-36 px-4 py-2.5 text-right font-semibold text-sm bg-slate-500/5 rounded-xl border border-slate-200/20">
                      {formatCurrency(parseFloat(row.quantity || 0) * parseFloat(row.rate || 0))}
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      disabled={rows.length === 1}
                      className="p-2.5 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all disabled:opacity-30 border border-transparent hover:border-rose-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add row + Total area */}
              <div className="flex justify-between items-center flex-wrap gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-sm font-semibold rounded-xl transition-all"
                >
                  <Plus className="w-4 h-4" /> Add Row (Alt+A)
                </button>

                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                    Grand Total
                  </span>
                  <span className="text-2xl font-bold text-slate-950 dark:text-white">
                    {formatCurrency(calculateTotal())}
                  </span>
                </div>
              </div>
            </div>

            {/* Narration and Submission */}
            <div className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Narration / Notes
                </label>
                <textarea
                  rows="2"
                  placeholder="e.g. Being goods sold on credit vide tax invoice no..."
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm"
                />
              </div>

              {message.text && (
                <div className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
                  message.type === 'success' 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}>
                  {message.type === 'success' && <CheckCircle className="w-4.5 h-4.5 shrink-0" />}
                  {message.text}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="flex items-center gap-2 px-6 py-3 bg-brand-light text-white text-sm font-semibold rounded-xl hover:bg-blue-600 transition-all shadow-md shadow-brand-light/10 disabled:opacity-50"
                >
                  <Save className="w-4.5 h-4.5" />
                  {submitLoading ? 'Posting...' : 'Save & Post Voucher (Ctrl+Enter)'}
                </button>
              </div>
            </div>

          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
