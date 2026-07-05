'use client';

import { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { 
  Plus, Search, Trash2, BookOpen, Layers, Mail, Phone, Tag, 
  ChevronRight, Sparkles, Building2, Package, Coins
} from 'lucide-react';
import { useKeyboard } from '../../components/keyboard/KeyboardContext';
import useKeyboardShortcuts from '../../components/keyboard/useKeyboardShortcuts';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function LedgersPage() {
  const [activeTab, setActiveTab] = useState('accounts'); // 'accounts' or 'stock'
  const [ledgers, setLedgers] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Keyboard navigation states
  const [selectedLedgerIndex, setSelectedLedgerIndex] = useState(0);
  const [selectedStockIndex, setSelectedStockIndex] = useState(0);

  // Form states - Ledgers
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [ledgerName, setLedgerName] = useState('');
  const [ledgerGroup, setLedgerGroup] = useState('Sundry Debtors');
  const [ledgerOpening, setLedgerOpening] = useState('0');
  const [ledgerEmail, setLedgerEmail] = useState('');
  const [ledgerPhone, setLedgerPhone] = useState('');

  // Form states - Stock Items
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockName, setStockName] = useState('');
  const [stockUnit, setStockUnit] = useState('pcs');
  const [stockOpeningQty, setStockOpeningQty] = useState('0');
  const [stockOpeningRate, setStockOpeningRate] = useState('0');

  const ledgerModalRef = useRef(null);
  const stockModalRef = useRef(null);
  const searchInputRef = useRef(null);

  const { setContextActive, focusManager } = useKeyboard();

  // Track active modal contexts
  useEffect(() => {
    setContextActive('MODAL', showLedgerModal || showStockModal);
    if (showLedgerModal && ledgerModalRef.current) {
      focusManager.pushAndFocus(ledgerModalRef.current.querySelector('input'));
    } else if (showStockModal && stockModalRef.current) {
      focusManager.pushAndFocus(stockModalRef.current.querySelector('input'));
    }
  }, [showLedgerModal, showStockModal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen to custom window events for command palette
  useEffect(() => {
    const openLedger = () => setShowLedgerModal(true);
    const openStock = () => setShowStockModal(true);

    window.addEventListener('openLedgerModal', openLedger);
    window.addEventListener('openStockModal', openStock);

    return () => {
      window.removeEventListener('openLedgerModal', openLedger);
      window.removeEventListener('openStockModal', openStock);
    };
  }, []);

  const fetchData = async () => {
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId) return;

    setLoading(true);
    try {
      if (activeTab === 'accounts') {
        const res = await fetch(`${API_BASE}/api/ledgers?companyId=${activeCompanyId}`);
        if (res.ok) {
          const data = await res.json();
          setLedgers(data);
          setSelectedLedgerIndex(0);
        }
      } else {
        const res = await fetch(`${API_BASE}/api/stock-items?companyId=${activeCompanyId}`);
        if (res.ok) {
          const data = await res.json();
          setStockItems(data);
          setSelectedStockIndex(0);
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Listen to company changed event
    window.addEventListener('companyChanged', fetchData);
    return () => {
      window.removeEventListener('companyChanged', fetchData);
    };
  }, [activeTab]);

  const handleCreateLedger = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId || !ledgerName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/ledgers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: activeCompanyId,
          name: ledgerName,
          group_name: ledgerGroup,
          opening_balance: parseFloat(ledgerOpening || 0),
          email: ledgerEmail,
          phone: ledgerPhone
        })
      });

      if (res.ok) {
        setShowLedgerModal(false);
        setLedgerName('');
        setLedgerOpening('0');
        setLedgerEmail('');
        setLedgerPhone('');
        fetchData();
        focusManager.popAndRestore();
      }
    } catch (err) {
      console.error('Error creating ledger:', err);
    }
  };

  const handleCreateStockItem = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId || !stockName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/stock-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: activeCompanyId,
          name: stockName,
          unit: stockUnit,
          opening_qty: parseFloat(stockOpeningQty || 0),
          opening_rate: parseFloat(stockOpeningRate || 0)
        })
      });

      if (res.ok) {
        setShowStockModal(false);
        setStockName('');
        setStockUnit('pcs');
        setStockOpeningQty('0');
        setStockOpeningRate('0');
        fetchData();
        focusManager.popAndRestore();
      }
    } catch (err) {
      console.error('Error creating stock item:', err);
    }
  };

  const handleDeleteLedger = async (id) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this ledger?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/ledgers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setLedgers(prev => prev.filter(l => l.id !== id));
        setSelectedLedgerIndex(0);
      }
    } catch (err) {
      console.error('Error deleting ledger:', err);
    }
  };

  const handleDeleteStockItem = async (id) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this stock item?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/stock-items/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setStockItems(prev => prev.filter(item => item.id !== id));
        setSelectedStockIndex(0);
      }
    } catch (err) {
      console.error('Error deleting stock item:', err);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount || 0);
  };

  const filteredLedgers = ledgers.filter(l => 
    l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.group_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredStockItems = stockItems.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Register ledger-specific hotkeys
  useKeyboardShortcuts([
    {
      id: 'create-ledger-hotkey',
      shortcut: 'Alt+L',
      description: 'Create New Account Ledger',
      context: 'LEDGER',
      handler: () => {
        setActiveTab('accounts');
        setShowLedgerModal(true);
      }
    },
    {
      id: 'create-stock-hotkey',
      shortcut: 'Alt+S',
      description: 'Create New Stock Item',
      context: 'LEDGER',
      handler: () => {
        setActiveTab('stock');
        setShowStockModal(true);
      }
    },
    {
      id: 'ledger-tab-left',
      shortcut: 'ArrowLeft',
      description: 'Switch to Accounts Tab',
      context: 'LEDGER',
      handler: () => {
        setActiveTab('accounts');
        setSearchQuery('');
      }
    },
    {
      id: 'ledger-tab-right',
      shortcut: 'ArrowRight',
      description: 'Switch to Stock Items Tab',
      context: 'LEDGER',
      handler: () => {
        setActiveTab('stock');
        setSearchQuery('');
      }
    },
    {
      id: 'ledger-row-down',
      shortcut: 'ArrowDown',
      description: 'Select Next Row',
      context: 'LEDGER',
      handler: () => {
        if (activeTab === 'accounts') {
          if (filteredLedgers.length > 0) {
            setSelectedLedgerIndex(prev => (prev + 1) % filteredLedgers.length);
          }
        } else {
          if (filteredStockItems.length > 0) {
            setSelectedStockIndex(prev => (prev + 1) % filteredStockItems.length);
          }
        }
      }
    },
    {
      id: 'ledger-row-up',
      shortcut: 'ArrowUp',
      description: 'Select Previous Row',
      context: 'LEDGER',
      handler: () => {
        if (activeTab === 'accounts') {
          if (filteredLedgers.length > 0) {
            setSelectedLedgerIndex(prev => (prev - 1 + filteredLedgers.length) % filteredLedgers.length);
          }
        } else {
          if (filteredStockItems.length > 0) {
            setSelectedStockIndex(prev => (prev - 1 + filteredStockItems.length) % filteredStockItems.length);
          }
        }
      }
    },
    {
      id: 'ledger-delete-row',
      shortcut: 'Delete',
      description: 'Delete Selected Record',
      context: 'LEDGER',
      handler: () => {
        if (activeTab === 'accounts') {
          const selected = filteredLedgers[selectedLedgerIndex];
          if (selected) handleDeleteLedger(selected.id);
        } else {
          const selected = filteredStockItems[selectedStockIndex];
          if (selected) handleDeleteStockItem(selected.id);
        }
      }
    },
    {
      id: 'ledger-focus-search',
      shortcut: 'Ctrl+F',
      description: 'Search List',
      context: 'LEDGER',
      handler: () => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
    },
    {
      id: 'modal-submit-ledger',
      shortcut: 'Ctrl+Enter',
      description: 'Save / Post Modal Form',
      context: 'MODAL',
      handler: () => {
        if (showLedgerModal) handleCreateLedger();
        else if (showStockModal) handleCreateStockItem();
      }
    },
    {
      id: 'modal-cancel',
      shortcut: 'Esc',
      description: 'Cancel / Close Modal',
      context: 'MODAL',
      priority: 10,
      handler: () => {
        setShowLedgerModal(false);
        setShowStockModal(false);
        focusManager.popAndRestore();
      }
    }
  ], [activeTab, selectedLedgerIndex, selectedStockIndex, filteredLedgers, filteredStockItems, showLedgerModal, showStockModal, ledgerName, stockName]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ledgers & Items</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Manage accounting ledgers and stock details. (Press <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-xs text-slate-600 dark:text-slate-400">Alt+L</kbd> for Ledger, <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-xs text-slate-600 dark:text-slate-400">Alt+S</kbd> for Item)
            </p>
          </div>
          <button
            onClick={() => activeTab === 'accounts' ? setShowLedgerModal(true) : setShowStockModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-light text-white text-sm font-semibold rounded-xl hover:bg-blue-600 transition-all shadow-md shadow-brand-light/10"
          >
            <Plus className="w-4 h-4" /> 
            {activeTab === 'accounts' ? 'Add Account Ledger' : 'Add Stock Item'}
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
          <button
            onClick={() => { setActiveTab('accounts'); setSearchQuery(''); }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 px-1 ${
              activeTab === 'accounts' 
                ? 'border-brand-light text-brand-light dark:text-brand-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Accounts & Ledgers
          </button>
          <button
            onClick={() => { setActiveTab('stock'); setSearchQuery(''); }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 px-1 ${
              activeTab === 'stock' 
                ? 'border-brand-light text-brand-light dark:text-brand-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Layers className="w-4 h-4" />
            Stock Items (Inventory)
          </button>
        </div>

        {/* Search Input */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={activeTab === 'accounts' ? 'Search accounts... (Ctrl+F)' : 'Search stock items... (Ctrl+F)'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm shadow-sm"
          />
        </div>

        {/* Dynamic List */}
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <div className="w-8 h-8 border-4 border-brand-light border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : activeTab === 'accounts' ? (
          /* Accounts Ledgers Table */
          <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden">
            {filteredLedgers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 font-semibold bg-slate-500/5">
                      <th className="px-6 py-4">Account Name</th>
                      <th className="px-6 py-4">Group</th>
                      <th className="px-6 py-4">Opening Bal.</th>
                      <th className="px-6 py-4">Current Bal.</th>
                      <th className="px-6 py-4">Contact Info</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                    {filteredLedgers.map((l, idx) => {
                      const isSelected = idx === selectedLedgerIndex;
                      return (
                        <tr 
                          key={l.id} 
                          className={`transition-all cursor-pointer ${
                            isSelected ? 'selected-row-kbd font-semibold' : 'hover:bg-slate-500/5'
                          }`}
                          onClick={() => setSelectedLedgerIndex(idx)}
                        >
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100 font-bold">{l.name}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              l.group_name === 'Sundry Debtors' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                              l.group_name === 'Sundry Creditors' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                              l.group_name === 'Bank Accounts' ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400' :
                              'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                            }`}>
                              {l.group_name}
                            </span>
                          </td>
                          <td className="px-6 py-4">{formatCurrency(l.opening_balance)}</td>
                          <td className={`px-6 py-4 font-semibold ${
                            l.current_balance > 0 ? 'text-emerald-600 dark:text-emerald-400' :
                            l.current_balance < 0 ? 'text-rose-600 dark:text-rose-400' : ''
                          }`}>
                            {formatCurrency(l.current_balance)}
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500 space-y-0.5">
                            {l.email && <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{l.email}</div>}
                            {l.phone && <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{l.phone}</div>}
                            {!l.email && !l.phone && <span className="text-slate-400">-</span>}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleDeleteLedger(l.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all inline-flex items-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-sm">No accounts found. Create one to get started.</p>
              </div>
            )}
          </div>
        ) : (
          /* Stock Items Table */
          <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden">
            {filteredStockItems.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 font-semibold bg-slate-500/5">
                      <th className="px-6 py-4">Item Name</th>
                      <th className="px-6 py-4">Unit</th>
                      <th className="px-6 py-4">Opening Qty.</th>
                      <th className="px-6 py-4">Opening Val.</th>
                      <th className="px-6 py-4">Current Qty.</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                    {filteredStockItems.map((item, idx) => {
                      const isSelected = idx === selectedStockIndex;
                      return (
                        <tr 
                          key={item.id} 
                          className={`transition-all cursor-pointer ${
                            isSelected ? 'selected-row-kbd font-semibold' : 'hover:bg-slate-500/5'
                          }`}
                          onClick={() => setSelectedStockIndex(idx)}
                        >
                          <td className="px-6 py-4 text-slate-900 dark:text-slate-100 font-bold">{item.name}</td>
                          <td className="px-6 py-4 text-xs font-medium uppercase text-slate-500">{item.unit}</td>
                          <td className="px-6 py-4">{item.opening_qty} {item.unit}</td>
                          <td className="px-6 py-4">{formatCurrency(item.opening_value)}</td>
                          <td className={`px-6 py-4 font-bold ${item.current_qty > 0 ? 'text-brand-light dark:text-brand-dark' : 'text-slate-400'}`}>
                            {item.current_qty} {item.unit}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleDeleteStockItem(item.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all inline-flex items-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center">
                <Layers className="w-10 h-10 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-sm">No stock items found. Add items to track inventory.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Ledger Modal */}
      {showLedgerModal && (
        <div 
          ref={ledgerModalRef}
          onKeyDown={(e) => focusManager.trapFocus(e, ledgerModalRef.current)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
        >
          <div className="glass w-full max-w-md p-6 rounded-3xl shadow-xl border border-slate-200/50 dark:border-slate-800/50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Coins className="w-5 h-5 text-brand-light" />
                Create Account Ledger
              </h3>
              <button 
                onClick={() => {
                  setShowLedgerModal(false);
                  focusManager.popAndRestore();
                }}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLedger} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Ledger Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Priyada Enterprises"
                  value={ledgerName}
                  onChange={(e) => setLedgerName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Account Group *
                </label>
                <select
                  value={ledgerGroup}
                  onChange={(e) => setLedgerGroup(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                >
                  <option value="Sundry Debtors">Sundry Debtors (Customers)</option>
                  <option value="Sundry Creditors">Sundry Creditors (Suppliers)</option>
                  <option value="Bank Accounts">Bank Accounts</option>
                  <option value="Cash-in-hand">Cash-in-hand</option>
                  <option value="Sales Accounts">Sales Accounts</option>
                  <option value="Purchase Accounts">Purchase Accounts</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Opening Balance (INR)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 5000 (positive for Dr, negative for Cr)"
                  value={ledgerOpening}
                  onChange={(e) => setLedgerOpening(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="email@company.com"
                    value={ledgerEmail}
                    onChange={(e) => setLedgerEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Phone
                  </label>
                  <input
                    type="text"
                    placeholder="10-digit number"
                    value={ledgerPhone}
                    onChange={(e) => setLedgerPhone(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLedgerModal(false);
                    focusManager.popAndRestore();
                  }}
                  className="px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium bg-brand-light text-white rounded-xl hover:bg-blue-600 shadow-md shadow-brand-light/10"
                >
                  Create Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Stock Item Modal */}
      {showStockModal && (
        <div 
          ref={stockModalRef}
          onKeyDown={(e) => focusManager.trapFocus(e, stockModalRef.current)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
        >
          <div className="glass w-full max-w-md p-6 rounded-3xl shadow-xl border border-slate-200/50 dark:border-slate-800/50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5 text-brand-light" />
                Add Stock Item
              </h3>
              <button 
                onClick={() => {
                  setShowStockModal(false);
                  focusManager.popAndRestore();
                }}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStockItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wireless Mouse"
                  value={stockName}
                  onChange={(e) => setStockName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Measurement Unit
                </label>
                <input
                  type="text"
                  placeholder="e.g. pcs, box, kgs"
                  value={stockUnit}
                  onChange={(e) => setStockUnit(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Opening Qty
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 100"
                    value={stockOpeningQty}
                    onChange={(e) => setStockOpeningQty(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Opening Rate (INR)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 250"
                    value={stockOpeningRate}
                    onChange={(e) => setStockOpeningRate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowStockModal(false);
                    focusManager.popAndRestore();
                  }}
                  className="px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium bg-brand-light text-white rounded-xl hover:bg-blue-600 shadow-md shadow-brand-light/10"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

// X element helper
const X = ({ className, ...props }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className} 
    {...props}
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);
