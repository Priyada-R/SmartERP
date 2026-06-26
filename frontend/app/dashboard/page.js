'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { 
  ArrowUpRight, ArrowDownRight, Users, Wallet, CreditCard, 
  TrendingUp, CircleDollarSign, Plus, ArrowRight, FileText
} from 'lucide-react';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function DashboardPage() {
  const router = useRouter();
  const [financials, setFinancials] = useState({
    sales: 0,
    purchases: 0,
    receivables: 0,
    payables: 0,
    cash: 0,
    bank: 0,
    netProfit: 0,
  });
  const [recentVouchers, setRecentVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    const activeCompanyId = localStorage.getItem('active_company_id');
    if (!activeCompanyId) return;

    setLoading(true);
    try {
      // 1. Fetch Financials
      const finRes = await fetch(`${API_BASE}/api/stock/financials?companyId=${activeCompanyId}`);
      if (finRes.ok) {
        const finData = await finRes.json();
        setFinancials(finData);
      }

      // 2. Fetch Recent Vouchers
      const vRes = await fetch(`${API_BASE}/api/vouchers?companyId=${activeCompanyId}`);
      if (vRes.ok) {
        const vData = await vRes.json();
        setRecentVouchers(vData.slice(0, 5)); // get top 5
      }
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Listen to custom company changed event
    window.addEventListener('companyChanged', fetchDashboardData);
    return () => {
      window.removeEventListener('companyChanged', fetchDashboardData);
    };
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(amount || 0);
  };

  const statCards = [
    { 
      title: 'Net Profit', 
      value: financials.netProfit, 
      icon: TrendingUp, 
      color: financials.netProfit >= 0 ? 'text-emerald-500 bg-emerald-500/10' : 'text-rose-500 bg-rose-500/10',
      isCurrency: true
    },
    { 
      title: 'Total Sales', 
      value: financials.sales, 
      icon: ArrowUpRight, 
      color: 'text-brand-light bg-brand-light/10',
      isCurrency: true
    },
    { 
      title: 'Total Purchases', 
      value: financials.purchases, 
      icon: ArrowDownRight, 
      color: 'text-amber-500 bg-amber-500/10',
      isCurrency: true
    },
    { 
      title: 'Receivables (Debtors)', 
      value: financials.receivables, 
      icon: Users, 
      color: 'text-blue-500 bg-blue-500/10',
      isCurrency: true
    },
    { 
      title: 'Payables (Creditors)', 
      value: financials.payables, 
      icon: CreditCard, 
      color: 'text-purple-500 bg-purple-500/10',
      isCurrency: true
    },
    { 
      title: 'Cash & Bank Balance', 
      value: financials.cash + financials.bank, 
      icon: Wallet, 
      color: 'text-teal-500 bg-teal-500/10',
      isCurrency: true
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Overview Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Real-time summary of accounts and transaction records.
            </p>
          </div>
          <button
            onClick={() => router.push('/vouchers')}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-light text-white text-sm font-semibold rounded-xl hover:bg-blue-600 transition-all shadow-md shadow-brand-light/10"
          >
            <Plus className="w-4 h-4" /> New Voucher Entry
          </button>
        </div>

        {/* Dashboard Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div 
                key={idx} 
                className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm hover:shadow-md transition-all hover:scale-[1.01]"
              >
                <div className="flex justify-between items-center mb-4">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {card.title}
                  </span>
                  <div className={`p-2.5 rounded-xl ${card.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-bold tracking-tight">
                  {card.isCurrency ? formatCurrency(card.value) : card.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Vouchers List */}
          <div className="lg:col-span-2 glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-light" />
                Recent Vouchers
              </h3>
              <button 
                onClick={() => router.push('/reports')}
                className="text-xs text-brand-light dark:text-brand-dark hover:underline flex items-center gap-1 font-semibold"
              >
                View Reports <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-brand-light border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : recentVouchers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                      <th className="pb-3">Date</th>
                      <th className="pb-3">Vch No.</th>
                      <th className="pb-3">Type</th>
                      <th className="pb-3">Party Name</th>
                      <th className="pb-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
                    {recentVouchers.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-500/5 transition-all">
                        <td className="py-3.5 text-slate-500">{v.date}</td>
                        <td className="py-3.5 font-medium">{v.voucher_number}</td>
                        <td className="py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            v.voucher_type === 'SALES' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                            v.voucher_type === 'PURCHASE' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                            'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          }`}>
                            {v.voucher_type}
                          </span>
                        </td>
                        <td className="py-3.5 font-medium">{v.party_ledger?.name || 'N/A'}</td>
                        <td className="py-3.5 text-right font-semibold">{formatCurrency(v.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                <p className="text-xs text-slate-400 mb-2">No vouchers registered yet.</p>
                <button 
                  onClick={() => router.push('/vouchers')}
                  className="text-xs text-brand-light hover:underline font-semibold"
                >
                  Create first voucher
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions & Shortcut links */}
          <div className="glass p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm space-y-6">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Quick Operations</h3>
            
            <div className="space-y-3">
              <button 
                onClick={() => router.push('/ledgers')}
                className="w-full flex items-center justify-between p-4 bg-slate-100/50 dark:bg-slate-900/50 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-all text-left group"
              >
                <div>
                  <h4 className="text-xs font-semibold">Ledger Management</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Create Customers, Suppliers, items</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </button>

              <button 
                onClick={() => router.push('/vouchers')}
                className="w-full flex items-center justify-between p-4 bg-slate-100/50 dark:bg-slate-900/50 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-all text-left group"
              >
                <div>
                  <h4 className="text-xs font-semibold">Sales / Purchase entry</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Create a tax invoice or purchase bill</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </button>

              <button 
                onClick={() => router.push('/reports')}
                className="w-full flex items-center justify-between p-4 bg-slate-100/50 dark:bg-slate-900/50 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-all text-left group"
              >
                <div>
                  <h4 className="text-xs font-semibold">Balance Sheet & Stock summary</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Verify real-time stock levels and P&L</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
