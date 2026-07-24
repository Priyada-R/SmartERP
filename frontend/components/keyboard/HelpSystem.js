'use client';

import { useEffect, useRef } from 'react';
import { useKeyboard } from './KeyboardContext';
import { Info, HelpCircle } from 'lucide-react';

export default function HelpSystem() {
  const { helpOpen, setHelpOpen, activeContexts, registry, focusManager } = useKeyboard();
  const modalRef = useRef(null);

  // Trap focus when open
  useEffect(() => {
    if (!helpOpen) return;

    const handleKeys = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setHelpOpen(false);
        focusManager.popAndRestore();
      }
    };

    window.addEventListener('keydown', handleKeys, true);
    return () => {
      window.removeEventListener('keydown', handleKeys, true);
    };
  }, [helpOpen, focusManager, setHelpOpen]);

  if (!helpOpen) return null;

  // Filter shortcuts to show only those belonging to active contexts
  const allShortcuts = registry.getAll();
  const activeShortcuts = allShortcuts.filter(s => activeContexts.has(s.context));

  // Group by context for cleaner layout
  const grouped = activeShortcuts.reduce((acc, s) => {
    acc[s.context] = acc[s.context] || [];
    acc[s.context].push(s);
    return acc;
  }, {});

  return (
    <div 
      ref={modalRef}
      onKeyDown={(e) => focusManager.trapFocus(e, modalRef.current)}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 text-white rounded-3xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-800">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-brand-light" />
            Active Keyboard Shortcuts
          </h3>
          <button 
            onClick={() => {
              setHelpOpen(false);
              focusManager.popAndRestore();
            }}
            className="text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded-xl bg-slate-800"
          >
            ESC Close
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <p className="text-xs text-slate-400 flex items-center gap-2 bg-brand-light/5 border border-brand-light/10 p-3 rounded-xl">
            <Info className="w-4 h-4 text-brand-light shrink-0" />
            Showing shortcuts currently available in your active view/actions. Press F11 or Ctrl+/ at any time to toggle.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.keys(grouped).map((ctx) => (
              <div key={ctx} className="space-y-2.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-brand-light dark:text-brand-dark block border-b border-slate-800 pb-1">
                  {ctx} Context
                </span>
                <div className="space-y-2">
                  {grouped[ctx].map((s) => (
                    <div key={s.id} className="flex justify-between items-center text-xs">
                      <span className="text-slate-300 pr-4">{s.description}</span>
                      <span className="flex gap-1 shrink-0">
                        {s.bindings.map(b => (
                          <kbd key={b} className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-[10px] font-mono font-bold text-brand-light shadow-sm">
                            {b}
                          </kbd>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 text-center text-[10px] text-slate-500">
          SSKD ERP Keyboard Navigation System • Operating like Tally ERP
        </div>
      </div>
    </div>
  );
}
