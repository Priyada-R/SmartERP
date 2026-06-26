'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { 
  BarChart3, FileSpreadsheet, Trash2, Search, ArrowRight,
  TrendingUp, TrendingDown, DollarSign, Package, AlertCircle
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('pl'); // 'pl', 'stock', 'statement'
  const [financials, setFinancials] = useState({
    sales: 0,
    purchases: 0,
    receivables: 0,
    payables: 0,
    cash: 0,
    bank: 0,
    netProfit: 0,
  });
  const [stockSummary, setStockSummary] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [vchQuery, setVchQuery] = useState('');

  const loadReportData = async () => {
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId) return;

    setLoading(true);
    try {
      if (activeTab === 'pl') {
        // Fetch financials + stock items valuation
        const finRes = await fetch(`${API_BASE}/api/stock/financials?companyId=${activeCompanyId}`);
        const stockRes = await fetch(`${API_BASE}/api/stock/summary?companyId=${activeCompanyId}`);
        if (finRes.ok && stockRes.ok) {
          const finData = await finRes.json();
          const stockData = await stockRes.json();
          setFinancials(finData);
          setStockSummary(stockData);
        }
      } else if (activeTab === 'stock') {
        // Fetch full stock summary
        const res = await fetch(`${API_BASE}/api/stock/summary?companyId=${activeCompanyId}`);
        if (res.ok) {
          const data = await res.json();
          setStockSummary(data);
        }
      } else {
        // Fetch all vouchers
        const res = await fetch(`${API_BASE}/api/vouchers?companyId=${activeCompanyId}`);
        if (res.ok) {
          const data = await res.json();
          setVouchers(data);
        }
      }
    } catch (err) {
      console.error('Error loading report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();

    // Listen to company change
    window.addEventListener('companyChanged', loadReportData);
    return () => {
      window.removeEventListener('companyChanged', loadReportData);
    };
  }, [activeTab]);

  const handleDeleteVoucher = async (id) => {
    if (!confirm('Are you sure you want to delete this voucher? All associated inventory transactions and ledger balances will be automatically reverted.')) return;
    try {
      const res = await fetch(`${API_BASE}/api/vouchers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setVouchers(vouchers.filter(v => v.id !== id));
        // Reload P&L or stock values if needed
        loadReportData();
      }
    } catch (err) {
      console.error('Error deleting voucher:', err);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount || 0);
  };

  // Calculate closing stock total valuation
  const totalClosingStockValue = stockSummary.reduce((sum, item) => sum + (item.closing_value || 0), 0);
  const totalOpeningStockValue = stockSummary.reduce((sum, item) => sum + (item.opening_value || 0), 0);

  // Gross profit = (Sales + Closing Stock) - (Purchases + Opening Stock)
  const grossProfit = (financials.sales + totalClosingStockValue) - (financials.purchases + totalOpeningStockValue);

  const filteredVouchers = vouchers.filter(v => 
    v.voucher_number.toLowerCase().includes(vchQuery.toLowerCase()) ||
    v.party_ledger?.name.toLowerCase().includes(vchQuery.toLowerCase()) ||
    v.voucher_type.toLowerCase().includes(vchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Financial Reports & Statements</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Analyze business health and ledger statements.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
          <button
            onClick={() => setActiveTab('pl')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 px-1 ${
              activeTab === 'pl' 
                ? 'border-brand-light text-brand-light dark:text-brand-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Profit & Loss Account
          </button>
          <button
            onClick={() => setActiveTab('stock')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 px-1 ${
              activeTab === 'stock' 
                ? 'border-brand-light text-brand-light dark:text-brand-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Package className="w-4 h-4" />
            Stock Summary Book
          </button>
          <button
            onClick={() => setActiveTab('statement')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 px-1 ${
              activeTab === 'statement' 
                ? 'border-brand-light text-brand-light dark:text-brand-dark' 
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Day Book (Voucher Statement)
          </button>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <div className="w-8 h-8 border-4 border-brand-light border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* PROFIT & LOSS ACCOUNT VIEW */}
            {activeTab === 'pl' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Trading / Expense Details (Debit side) */}
                <div className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-2">
                    Expenses / debits
                  </h3>
                  
                  <div className="space-y-3.5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Opening Stock</span>
                      <span className="font-semibold">{formatCurrency(totalOpeningStockValue)}</span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Add: Purchase Accounts</span>
                      <span className="font-semibold">{formatCurrency(financials.purchases)}</span>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-900 pt-3 flex justify-between items-center text-sm font-bold">
                      <span>Total Costs (Dr)</span>
                      <span>{formatCurrency(totalOpeningStockValue + financials.purchases)}</span>
                    </div>
                  </div>
                </div>

                {/* Income / Revenue Details (Credit side) */}
                <div className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-2">
                    Incomes / Credits
                  </h3>
                  
                  <div className="space-y-3.5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Sales Accounts</span>
                      <span className="font-semibold">{formatCurrency(financials.sales)}</span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Closing Stock Value</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(totalClosingStockValue)}
                      </span>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-900 pt-3 flex justify-between items-center text-sm font-bold">
                      <span>Total Revenue (Cr)</span>
                      <span>{formatCurrency(financials.sales + totalClosingStockValue)}</span>
                    </div>
                  </div>
                </div>

                {/* Final Net Profit/Loss Widget */}
                <div className="md:col-span-2 glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center justify-between flex-wrap gap-4 bg-gradient-to-tr from-brand-light/5 to-gold-500/5">
                  <div className="flex items-center gap-4">
                    <div className={`p-3.5 rounded-2xl ${grossProfit >= 0 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}`}>
                      {grossProfit >= 0 ? <TrendingUp className="w-8 h-8" /> : <TrendingDown className="w-8 h-8" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">Net Profit / Earnings</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Calculated after closing stock valuation</p>
                    </div>
                  </div>
                  <div className={`text-3xl font-extrabold tracking-tight ${grossProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatCurrency(grossProfit)}
                  </div>
                </div>
              </div>
            )}

            {/* STOCK SUMMARY VIEW */}
            {activeTab === 'stock' && (
              <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden">
                {stockSummary.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 font-semibold bg-slate-500/5">
                          <th className="px-6 py-4">Item Description</th>
                          <th className="px-6 py-4 text-center">Opening Stock</th>
                          <th className="px-6 py-4 text-center">Inwards (Purchase)</th>
                          <th className="px-6 py-4 text-center">Outwards (Sales)</th>
                          <th className="px-6 py-4 text-center">Closing Stock</th>
                          <th className="px-6 py-4 text-right">Closing Valuation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
                        {stockSummary.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-500/5 transition-all">
                            <td className="px-6 py-4 font-bold text-sm text-slate-900 dark:text-slate-100">{item.name}</td>
                            <td className="px-6 py-4 text-center text-slate-500">
                              {item.opening_qty} {item.unit} <br />
                              <span className="text-[10px]">{formatCurrency(item.opening_value)}</span>
                            </td>
                            <td className="px-6 py-4 text-center text-slate-500">
                              {item.inwards_qty} {item.unit} <br />
                              <span className="text-[10px] text-emerald-600">{formatCurrency(item.inwards_val)}</span>
                            </td>
                            <td className="px-6 py-4 text-center text-slate-500">
                              {item.outwards_qty} {item.unit} <br />
                              <span className="text-[10px] text-rose-500">{formatCurrency(item.outwards_val)}</span>
                            </td>
                            <td className="px-6 py-4 text-center font-semibold text-brand-light dark:text-brand-dark">
                              {item.closing_qty} {item.unit}
                            </td>
                            <td className="px-6 py-4 text-right font-bold text-sm">
                              {formatCurrency(item.closing_value)} <br />
                              <span className="text-[9px] font-normal text-slate-400">@ {formatCurrency(item.closing_rate)} / {item.unit}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-12 text-center">
                    <Package className="w-10 h-10 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500 text-sm">No inventory recorded. Create stock items and post vouchers.</p>
                  </div>
                )}
              </div>
            )}

            {/* DAY BOOK / STATEMENT VIEW */}
            {activeTab === 'statement' && (
              <div className="space-y-4">
                {/* Search / filter in Statement */}
                <div className="relative max-w-md">
                  <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by voucher number, party, type..."
                    value={vchQuery}
                    onChange={(e) => setVchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/30 focus:border-brand-light text-sm shadow-sm"
                  />
                </div>

                <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden">
                  {filteredVouchers.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 font-semibold bg-slate-500/5">
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Voucher No.</th>
                            <th className="px-6 py-4">Voucher Type</th>
                            <th className="px-6 py-4">Particulars (Party Ledger)</th>
                            <th className="px-6 py-4">Narration</th>
                            <th className="px-6 py-4 text-right">Amount</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                          {filteredVouchers.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-500/5 transition-all align-top">
                              <td className="px-6 py-4 text-xs text-slate-500">{v.date}</td>
                              <td className="px-6 py-4 font-bold">{v.voucher_number}</td>
                              <td className="px-6 py-4 text-xs">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  v.voucher_type === 'SALES' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                                  v.voucher_type === 'PURCHASE' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                                  'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                }`}>
                                  {v.voucher_type}
                                </span>
                              </td>
                              <td className="px-6 py-4 font-semibold">
                                {v.party_ledger?.name}
                                {v.items && v.items.length > 0 && (
                                  <div className="mt-1 text-[10px] font-normal text-slate-500 space-y-0.5">
                                    {v.items.map((item, idx) => (
                                      <div key={idx}>
                                        - {item.stock_item?.name}: {item.quantity} {item.stock_item?.unit} @ {formatCurrency(item.rate)}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-500 italic max-w-xs truncate">{v.narration || '-'}</td>
                              <td className="px-6 py-4 text-right font-bold">{formatCurrency(v.amount)}</td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  onClick={() => handleDeleteVoucher(v.id)}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all inline-flex items-center"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-12 text-center">
                      <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500 text-sm">No transactions matched the search query.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
