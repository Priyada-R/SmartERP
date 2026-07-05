'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useTheme } from './ThemeProvider';
import { 
  Sun, Moon, LogOut, Building, Plus, LayoutDashboard, 
  BookOpen, Receipt, BarChart3, ChevronRight, Menu, X, Sparkles
} from 'lucide-react';

import { useKeyboard } from './keyboard/KeyboardContext';
import useKeyboardShortcuts from './keyboard/useKeyboardShortcuts';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  
  // Keyboard context hooks
  const { 
    pushContext, 
    popContext, 
    setContextActive, 
    focusManager,
    setCommandPaletteOpen
  } = useKeyboard();
  
  const [user, setUser] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyAddress, setNewCompanyAddress] = useState('');
  const [newCompanyGstin, setNewCompanyGstin] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const companyModalRef = useRef(null);
  const companySelectRef = useRef(null);

  // Pathname Context Synchronizer
  useEffect(() => {
    // Determine screen context based on route
    let activeScreenContext = 'HOME';
    if (pathname.startsWith('/ledgers')) activeScreenContext = 'LEDGER';
    else if (pathname.startsWith('/vouchers')) activeScreenContext = 'VOUCHER';
    else if (pathname.startsWith('/reports')) activeScreenContext = 'REPORTS';

    pushContext(activeScreenContext);
    
    return () => {
      popContext(activeScreenContext);
    };
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Company Modal Context Tracker
  useEffect(() => {
    setContextActive('MODAL', showCompanyModal);
    if (showCompanyModal && companyModalRef.current) {
      focusManager.pushAndFocus(companyModalRef.current.querySelector('input'));
    }
  }, [showCompanyModal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for custom global events triggered from Command Palette
  useEffect(() => {
    const openCo = () => setShowCompanyModal(true);
    window.addEventListener('openCompanyModal', openCo);
    return () => {
      window.removeEventListener('openCompanyModal', openCo);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('demo_session');
    localStorage.removeItem('active_company_id');
    router.push('/login');
  };

  // Register layout-specific shortcuts
  useKeyboardShortcuts([
    {
      id: 'focus-company-dropdown',
      shortcut: 'F1',
      description: 'Open Company Selection',
      context: 'GLOBAL',
      handler: () => {
        if (companySelectRef.current) {
          companySelectRef.current.focus();
        }
      }
    },
    {
      id: 'company-info',
      shortcut: 'F3',
      description: 'Company Information Modal',
      context: 'GLOBAL',
      handler: () => {
        setShowCompanyModal(true);
      }
    },
    {
      id: 'go-home',
      shortcut: 'Ctrl+H',
      description: 'Go to Home Dashboard',
      context: 'GLOBAL',
      handler: () => router.push('/dashboard')
    },
    {
      id: 'global-logout',
      shortcut: 'Ctrl+Q',
      description: 'Logout / Sign Out',
      context: 'GLOBAL',
      handler: handleLogout
    },
    {
      id: 'escape-layout-overlays',
      shortcut: 'Esc',
      description: 'Close Modals and Menus',
      context: 'GLOBAL',
      priority: 5,
      handler: () => {
        if (showCompanyModal) {
          setShowCompanyModal(false);
          focusManager.popAndRestore();
        }
      }
    }
  ], [showCompanyModal, companies]);

  // Authenticate and load companies
  useEffect(() => {
    const session = localStorage.getItem('demo_session');
    if (!session) {
      router.push('/login');
      return;
    }
    const userData = JSON.parse(session);
    setUser(userData);

    fetchCompanies(userData.id);
  }, [router]);

  const fetchCompanies = async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/api/companies?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
        
        // Restore active company from localStorage
        const storedCompanyId = localStorage.getItem('active_company_id');
        if (storedCompanyId && data.some(c => c.id === storedCompanyId)) {
          const active = data.find(c => c.id === storedCompanyId);
          setSelectedCompany(active);
        } else if (data.length > 0) {
          setSelectedCompany(data[0]);
          localStorage.setItem('active_company_id', data[0].id);
        } else {
          // Force company creation if none exists
          setShowCompanyModal(true);
        }
      }
    } catch (err) {
      console.error('Error fetching companies:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/companies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCompanyName,
          address: newCompanyAddress,
          gstin: newCompanyGstin,
          userId: user?.id
        })
      });

      if (res.ok) {
        const newComp = await res.json();
        setCompanies([...companies, newComp]);
        setSelectedCompany(newComp);
        localStorage.setItem('active_company_id', newComp.id);
        setShowCompanyModal(false);
        setNewCompanyName('');
        setNewCompanyAddress('');
        setNewCompanyGstin('');
        // Trigger a reload of the page to refresh stats
        window.dispatchEvent(new Event('companyChanged'));
      }
    } catch (err) {
      console.error('Error creating company:', err);
    }
  };

  const handleCompanyChange = (companyId) => {
    const comp = companies.find(c => c.id === companyId);
    if (comp) {
      setSelectedCompany(comp);
      localStorage.setItem('active_company_id', comp.id);
      // Dispatch custom event so pages know to reload metrics
      window.dispatchEvent(new Event('companyChanged'));
    }
  };

  const navItems = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Ledgers & Items', path: '/ledgers', icon: BookOpen },
    { name: 'Voucher Entry', path: '/vouchers', icon: Receipt },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-8 h-8 border-4 border-brand-light border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors duration-300">
      
      {/* Sidebar for Desktop */}
      <aside className={`fixed inset-y-0 left-0 z-20 w-64 glass border-r border-slate-200/50 dark:border-slate-800/50 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col`}>
        {/* Brand */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="p-1.5 bg-gradient-to-tr from-brand-light to-gold-500 rounded-lg shadow-sm">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-950 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
            Smart<span className="text-brand-light dark:text-brand-dark">ERP</span>
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => {
                  router.push(item.path);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-brand-light text-white shadow-md shadow-brand-light/10' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                {item.name}
                {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
              </button>
            );
          })}
        </nav>

        {/* Footer info / Logout */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-brand-light/10 dark:bg-brand-dark/10 flex items-center justify-center text-brand-light dark:text-brand-dark font-bold text-sm">
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{user?.email}</p>
              <p className="text-[10px] text-slate-500">Administrator</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-16 sticky top-0 z-10 glass border-b border-slate-200/50 dark:border-slate-800/50 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 -ml-2 rounded-lg md:hidden hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Company Selection Dropdown */}
            <div className="flex items-center gap-2.5">
              <Building className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              {companies.length > 0 ? (
                <select
                  ref={companySelectRef}
                  value={selectedCompany?.id || ''}
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  className="bg-transparent border-none text-sm font-semibold focus:ring-0 focus:outline-none cursor-pointer text-slate-800 dark:text-slate-100"
                >
                  {companies.map(c => (
                    <option key={c.id} value={c.id} className="dark:bg-slate-950 text-slate-800 dark:text-slate-100">
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm font-medium text-slate-500">No Company Selected</span>
              )}
              <button
                onClick={() => setShowCompanyModal(true)}
                className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-900 text-brand-light dark:text-brand-dark"
                title="Create New Company"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Night mode toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-all text-slate-600 dark:text-slate-300"
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-gold-500" />}
            </button>
          </div>
        </header>

        {/* Content Box */}
        <main className="flex-grow p-4 sm:p-6 overflow-y-auto">
          {selectedCompany ? (
            children
          ) : (
            <div className="h-full flex items-center justify-center flex-col text-center p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
              <Building className="w-12 h-12 text-slate-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Company Active</h3>
              <p className="text-sm text-slate-500 max-w-sm mb-6">
                You must select or create a company to begin managing ledgers and posting vouchers.
              </p>
              <button
                onClick={() => setShowCompanyModal(true)}
                className="px-5 py-2.5 bg-brand-light text-white font-medium rounded-xl hover:bg-blue-600 transition-all text-sm flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create Company
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Create Company Modal */}
      {showCompanyModal && (
        <div 
          ref={companyModalRef}
          onKeyDown={(e) => focusManager.trapFocus(e, companyModalRef.current)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
        >
          <div className="glass w-full max-w-md p-6 rounded-3xl shadow-xl border border-slate-200/50 dark:border-slate-800/50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Building className="w-5 h-5 text-brand-light" />
                Create New Company
              </h3>
              {companies.length > 0 && (
                <button 
                  onClick={() => setShowCompanyModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <form onSubmit={handleCreateCompany} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Corporation"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Address
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. 123 Business Rd, Suite 100"
                  value={newCompanyAddress}
                  onChange={(e) => setNewCompanyAddress(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  GSTIN
                </label>
                <input
                  type="text"
                  placeholder="e.g. 27AAAAA1111A1Z1"
                  value={newCompanyGstin}
                  onChange={(e) => setNewCompanyGstin(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light/50 text-sm"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                {companies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompanyModal(false)}
                    className="px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium bg-brand-light text-white rounded-xl hover:bg-blue-600 shadow-md shadow-brand-light/10"
                >
                  Create Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
