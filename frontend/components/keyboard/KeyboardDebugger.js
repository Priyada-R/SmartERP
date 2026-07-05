'use client';

import { useState, useEffect } from 'react';
import { useKeyboard } from './KeyboardContext';

export default function KeyboardDebugger() {
  const { 
    activeContexts, 
    registry, 
    lastExecuted, 
    lastPressed, 
    debuggerOpen, 
    setDebuggerOpen 
  } = useKeyboard();

  const [activeElement, setActiveElement] = useState('None');

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleFocusChange = () => {
      const active = document.activeElement;
      if (!active || active === document.body) {
        setActiveElement('document.body');
        return;
      }
      
      let desc = active.tagName.toLowerCase();
      if (active.id) desc += `#${active.id}`;
      if (active.className) {
        // take first 2 classes for clean display
        const classes = active.className.split(' ').filter(Boolean).slice(0, 2).join('.');
        if (classes) desc += `.${classes}`;
      }
      setActiveElement(desc);
    };

    document.addEventListener('focusin', handleFocusChange);
    document.addEventListener('focusout', handleFocusChange);
    
    // initial check
    handleFocusChange();

    return () => {
      document.removeEventListener('focusin', handleFocusChange);
      document.removeEventListener('focusout', handleFocusChange);
    };
  }, []);

  if (process.env.NODE_ENV !== 'development' || !debuggerOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 glass p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl text-xs font-mono space-y-3 bg-white/95 dark:bg-slate-950/95 max-h-96 overflow-y-auto">
      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-1.5">
        <span className="font-bold text-brand-light dark:text-brand-dark flex items-center gap-1">
          ⌨️ Keyboard Debugger
        </span>
        <button 
          onClick={() => setDebuggerOpen(false)}
          className="text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-900"
        >
          Close
        </button>
      </div>

      <div className="space-y-1.5">
        <div>
          <span className="text-slate-400">Focus: </span>
          <span className="text-amber-500 font-semibold">{activeElement}</span>
        </div>
        <div>
          <span className="text-slate-400">Last Key: </span>
          <span className="text-emerald-500 font-semibold">{lastPressed || 'None'}</span>
        </div>
        <div>
          <span className="text-slate-400">Last Exec: </span>
          {lastExecuted ? (
            <span className="text-blue-500 font-semibold">
              {lastExecuted.id} ({lastExecuted.context})
            </span>
          ) : (
            <span className="text-slate-500">None</span>
          )}
        </div>
        <div>
          <span className="text-slate-400">Active Contexts:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {Array.from(activeContexts).map((ctx) => (
              <span key={ctx} className="px-1.5 py-0.5 rounded bg-brand-light/10 text-brand-light dark:text-brand-dark text-[10px] font-bold">
                {ctx}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Registered ({registry.getAll().length}):</span>
        <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
          {registry.getAll().map((s) => (
            <div key={s.id} className="flex justify-between items-center text-[10px] text-slate-600 dark:text-slate-400">
              <span className="truncate max-w-[140px]">{s.id}</span>
              <span className="px-1 py-0.2 bg-slate-100 dark:bg-slate-900 rounded font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                {s.bindings.join(', ')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
