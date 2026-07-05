'use client';

import { useState, useEffect, useRef } from 'react';
import { useKeyboard } from './KeyboardContext';
import { Calculator as CalcIcon, History, Play, AlertCircle } from 'lucide-react';

export default function Calculator() {
  const { calculatorOpen, setCalculatorOpen, focusManager } = useKeyboard();
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  
  const drawerRef = useRef(null);
  const inputRef = useRef(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('calculator_history');
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  // Trap focus and listen to keystrokes inside calculator when open
  useEffect(() => {
    if (!calculatorOpen) return;

    // Focus input field
    if (inputRef.current) {
      focusManager.pushAndFocus(inputRef.current);
    }

    const handleCalcKeys = (e) => {
      // Escape closes
      if (e.key === 'Escape') {
        e.preventDefault();
        setCalculatorOpen(false);
        focusManager.popAndRestore();
      }
    };

    window.addEventListener('keydown', handleCalcKeys, true);
    return () => {
      window.removeEventListener('keydown', handleCalcKeys, true);
    };
  }, [calculatorOpen, focusManager, setCalculatorOpen]);

  const sanitizeAndEvaluate = (expr) => {
    if (!expr.trim()) return;
    setError(null);

    // Sanitize to prevent arbitrary code execution
    // Only allow: digits, whitespace, +, -, *, /, %, ., (, )
    const sanitized = expr.replace(/[^0-9\s+\-*/%().]/g, '');

    try {
      // Evaluate expression
      const evalFn = new Function(`return (${sanitized})`);
      const value = evalFn();
      
      if (value === undefined || isNaN(value) || !isFinite(value)) {
        throw new Error('Invalid calculation');
      }

      const formattedVal = String(Number(value.toFixed(4)));
      setResult(formattedVal);

      // Add to history
      const newHistory = [{ expr, val: formattedVal }, ...history.slice(0, 19)];
      setHistory(newHistory);
      localStorage.setItem('calculator_history', JSON.stringify(newHistory));
    } catch (err) {
      setError('Math Error');
      setResult('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sanitizeAndEvaluate(expression);
    }
  };

  // Insert result into the previously focused input field
  const handleInsertValue = () => {
    if (!result) return;
    
    // Pop calculator context
    setCalculatorOpen(false);
    focusManager.popAndRestore();

    // Small delay to allow focus restoration before writing value
    setTimeout(() => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
        try {
          // Trigger React's state setter hook on value injection
          const nativeValueSetter = Object.getOwnPropertyDescriptor(
            active.tagName === 'INPUT' ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype,
            'value'
          ).set;
          nativeValueSetter.call(active, result);
          active.dispatchEvent(new Event('input', { bubbles: true }));
          active.dispatchEvent(new Event('change', { bubbles: true }));
        } catch (err) {
          active.value = result;
        }
      }
    }, 100);
  };

  if (!calculatorOpen) return null;

  return (
    <div 
      ref={drawerRef}
      onKeyDown={(e) => focusManager.trapFocus(e, drawerRef.current)}
      className="fixed inset-y-0 right-0 z-50 w-96 bg-slate-900 border-l border-slate-800 text-white shadow-2xl flex flex-col p-6 font-sans transition-transform duration-300"
    >
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
        <h3 className="font-semibold text-lg flex items-center gap-2">
          <CalcIcon className="w-5 h-5 text-brand-light" />
          ERP Calculator
        </h3>
        <button 
          onClick={() => {
            setCalculatorOpen(false);
            focusManager.popAndRestore();
          }}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
        >
          ESC Close
        </button>
      </div>

      {/* Main calc screen */}
      <div className="space-y-4 flex-grow flex flex-col">
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-right space-y-1 relative">
          <div className="text-xs text-slate-400 min-h-[16px] break-all">{expression}</div>
          <div className="text-2xl font-bold font-mono tracking-wide break-all text-brand-light">
            {result || (error ? <span className="text-rose-500 text-sm flex items-center justify-end gap-1"><AlertCircle className="w-4 h-4" />{error}</span> : '0')}
          </div>
        </div>

        {/* Input box */}
        <div>
          <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Enter Calculation</label>
          <input
            ref={inputRef}
            type="text"
            placeholder="e.g. 500 * 1.18"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            onKeyDown={handleKeyPress}
            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-light font-mono text-sm"
          />
        </div>

        {/* Result Action */}
        {result && (
          <button
            onClick={handleInsertValue}
            className="w-full py-3 bg-brand-light text-white font-semibold rounded-xl hover:bg-blue-600 transition-all text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-light/20"
          >
            <Play className="w-4 h-4" /> Insert Value into Field (Enter)
          </button>
        )}

        {/* History list */}
        <div className="flex-1 flex flex-col border-t border-slate-800 pt-4">
          <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1 mb-2">
            <History className="w-3.5 h-3.5" /> Previous calculations
          </span>
          <div className="flex-1 overflow-y-auto space-y-2 max-h-[220px] pr-1">
            {history.length > 0 ? (
              history.map((h, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setExpression(h.expr);
                    setResult(h.val);
                  }}
                  className="w-full p-2.5 bg-slate-950/60 rounded-xl border border-slate-800/40 hover:border-slate-700 transition-all text-left text-xs font-mono flex justify-between items-center group"
                >
                  <span className="text-slate-400 group-hover:text-slate-200 truncate pr-2">{h.expr}</span>
                  <span className="text-brand-light font-bold shrink-0">{h.val}</span>
                </button>
              ))
            ) : (
              <div className="text-xs text-slate-500 italic text-center py-6">No history yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
