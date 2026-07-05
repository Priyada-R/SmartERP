'use client';

import { useState, useEffect, useRef } from 'react';
import { useKeyboard } from './KeyboardContext';
import { useRouter } from 'next/navigation';
import { Search, Sparkles, HelpCircle, Terminal } from 'lucide-react';

export default function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, focusManager, toggleTheme } = useKeyboard();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Command Index
  const commands = [
    { name: 'Go to Dashboard', cat: 'Screens', action: () => router.push('/dashboard'), keywords: 'home overview stats main' },
    { name: 'Go to Ledgers & Stock Items', cat: 'Screens', action: () => router.push('/ledgers'), keywords: 'ledger accounts items inventory list' },
    { name: 'Go to Voucher Entry', cat: 'Screens', action: () => router.push('/vouchers'), keywords: 'sales purchase invoice payment transaction bill' },
    { name: 'Go to Reports', cat: 'Screens', action: () => router.push('/reports'), keywords: 'profit loss pl balance sheet stock book statement daybook' },
    
    { name: 'Create Account Ledger', cat: 'Masters', action: () => { router.push('/ledgers'); setTimeout(() => window.dispatchEvent(new Event('openLedgerModal')), 200); }, keywords: 'new add account customer supplier client bank vendor' },
    { name: 'Create Stock Item', cat: 'Masters', action: () => { router.push('/ledgers'); setTimeout(() => window.dispatchEvent(new Event('openStockModal')), 200); }, keywords: 'new add inventory product goods unit measure' },
    
    { name: 'New Sales Invoice (F8)', cat: 'Vouchers', action: () => { router.push('/vouchers'); setTimeout(() => window.dispatchEvent(new CustomEvent('changeVoucherType', { detail: 'SALES' })), 200); }, keywords: 'billing sell invoice tax debtor' },
    { name: 'New Purchase Voucher (F9)', cat: 'Vouchers', action: () => { router.push('/vouchers'); setTimeout(() => window.dispatchEvent(new CustomEvent('changeVoucherType', { detail: 'PURCHASE' })), 200); }, keywords: 'buy stock inward receipt supplier creditor' },
    
    { name: 'View Profit & Loss Statement', cat: 'Reports', action: () => { router.push('/reports'); setTimeout(() => window.dispatchEvent(new CustomEvent('changeReportTab', { detail: 'pl' })), 200); }, keywords: 'income expense gross net revenue pl' },
    { name: 'View Stock Summary Book', cat: 'Reports', action: () => { router.push('/reports'); setTimeout(() => window.dispatchEvent(new CustomEvent('changeReportTab', { detail: 'stock' })), 200); }, keywords: 'inventory closing value average rate unit' },
    { name: 'View Day Book Transaction Log', cat: 'Reports', action: () => { router.push('/reports'); setTimeout(() => window.dispatchEvent(new CustomEvent('changeReportTab', { detail: 'statement' })), 200); }, keywords: 'voucher logs list delete statement history' },
    
    { name: 'Create New Company', cat: 'Settings', action: () => { window.dispatchEvent(new Event('openCompanyModal')); }, keywords: 'add firm select business settings organisation' },
    { name: 'Toggle Light/Dark Theme', cat: 'Settings', action: () => toggleTheme(), keywords: 'night dark light modes shift style' },
    { name: 'Open Help Cheat Sheet', cat: 'Settings', action: () => { window.dispatchEvent(new Event('openHelpModal')); }, keywords: 'shortcuts keymaps keyboard guide instructions help' },
    { name: 'Sign Out / Logout (Ctrl+Q)', cat: 'Settings', action: () => { localStorage.removeItem('demo_session'); localStorage.removeItem('active_company_id'); router.push('/login'); }, keywords: 'exit leave session' }
  ];

  // Filtering based on fuzzy query matching
  const filtered = commands.filter(cmd => {
    const term = query.toLowerCase();
    return (
      cmd.name.toLowerCase().includes(term) ||
      cmd.cat.toLowerCase().includes(term) ||
      cmd.keywords.toLowerCase().includes(term)
    );
  });

  // Adjust selection bounds on search
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Focus trap and listener
  useEffect(() => {
    if (!commandPaletteOpen) return;

    setQuery('');
    setSelectedIndex(0);

    if (inputRef.current) {
      focusManager.pushAndFocus(inputRef.current);
    }

    const handleKeys = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandPaletteOpen(false);
        focusManager.popAndRestore();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          filtered[selectedIndex].action();
          setCommandPaletteOpen(false);
          focusManager.popAndRestore();
        }
      }
    };

    window.addEventListener('keydown', handleKeys, true);
    return () => {
      window.removeEventListener('keydown', handleKeys, true);
    };
  }, [commandPaletteOpen, selectedIndex, filtered.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!commandPaletteOpen) return null;

  return (
    <div 
      ref={containerRef}
      onKeyDown={(e) => focusManager.trapFocus(e, containerRef.current)}
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
        
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search action..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent border-none outline-none focus:ring-0 text-sm placeholder-slate-500 font-sans"
          />
          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono shrink-0">
            ESC to close
          </span>
        </div>

        {/* Results */}
        <div className="flex-1 max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length > 0 ? (
            filtered.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    cmd.action();
                    setCommandPaletteOpen(false);
                    focusManager.popAndRestore();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all text-left group ${
                    isSelected 
                      ? 'bg-brand-light text-white font-semibold' 
                      : 'text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Terminal className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                    <span className="text-xs font-sans">{cmd.name}</span>
                  </div>
                  <span className={`text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded ${
                    isSelected 
                      ? 'bg-white/20 text-white' 
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {cmd.cat}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-slate-500 text-center">
              <HelpCircle className="w-8 h-8 mb-2 text-slate-600" />
              <p className="text-xs">No commands match your query</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
