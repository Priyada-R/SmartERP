'use client';

import { useState, useEffect, useRef } from 'react';
import { KeyboardContext } from './KeyboardContext';
import { ShortcutRegistry, getShortcutString } from './ShortcutRegistry';
import { FocusManager } from './FocusManager';
import { ShortcutResolver } from './ShortcutResolver';
import { useTheme } from '../ThemeProvider';

// Overlays
import Calculator from './Calculator';
import CommandPalette from './CommandPalette';
import HelpSystem from './HelpSystem';
import KeyboardDebugger from './KeyboardDebugger';

export default function KeyboardProvider({ children }) {
  const [activeContexts, setActiveContexts] = useState(new Set(['GLOBAL']));
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [debuggerOpen, setDebuggerOpen] = useState(process.env.NODE_ENV === 'development');
  
  const [lastPressed, setLastPressed] = useState('');
  const [lastExecuted, setLastExecuted] = useState(null);

  const registry = useRef(new ShortcutRegistry());
  const focusManager = useRef(new FocusManager());
  const { toggleTheme } = useTheme();

  // Helper context activation methods
  const pushContext = (context) => {
    setActiveContexts(prev => {
      const next = new Set(prev);
      next.add(context);
      return next;
    });
  };

  const popContext = (context) => {
    setActiveContexts(prev => {
      const next = new Set(prev);
      next.delete(context);
      return next;
    });
  };

  const setContextActive = (context, isActive) => {
    if (isActive) pushContext(context);
    else popContext(context);
  };

  const registerShortcut = (config) => {
    registry.current.register(config);
  };

  const unregisterShortcut = (id) => {
    registry.current.unregister(id);
  };

  // Bind F-key overlays
  useEffect(() => {
    registerShortcut({
      id: 'toggle-calculator',
      shortcut: 'F4',
      description: 'Open Calculator',
      context: 'GLOBAL',
      handler: () => {
        setCalculatorOpen(prev => {
          if (!prev) focusManager.current.pushAndFocus();
          else focusManager.current.popAndRestore();
          return !prev;
        });
      }
    });

    registerShortcut({
      id: 'toggle-command-palette',
      shortcut: 'Ctrl+K',
      description: 'Open Command Palette',
      context: 'GLOBAL',
      handler: () => {
        setCommandPaletteOpen(prev => {
          if (!prev) focusManager.current.pushAndFocus();
          else focusManager.current.popAndRestore();
          return !prev;
        });
      }
    });

    registerShortcut({
      id: 'toggle-help-system',
      shortcut: 'Ctrl+/, F11',
      description: 'Keyboard Shortcuts Cheat Sheet',
      context: 'GLOBAL',
      handler: () => {
        setHelpOpen(prev => {
          if (!prev) focusManager.current.pushAndFocus();
          else focusManager.current.popAndRestore();
          return !prev;
        });
      }
    });

    registerShortcut({
      id: 'toggle-debugger',
      shortcut: 'Ctrl+Shift+D',
      description: 'Toggle Keyboard Debugger',
      context: 'GLOBAL',
      handler: () => {
        setDebuggerOpen(prev => !prev);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Global keydown interception
  useEffect(() => {
    const handleKeyDown = (e) => {
      // 1. Normalize keystroke to standard keycombo string
      const shortcutStr = getShortcutString(e);
      if (!shortcutStr) return;

      setLastPressed(shortcutStr);

      // 2. Fetch and resolve prioritized matching shortcut
      const matches = registry.current.getMatching(shortcutStr, activeContexts);
      const matched = ShortcutResolver.resolve(matches);

      if (matched) {
        if (matched.preventDefault) e.preventDefault();
        e.stopPropagation();
        
        // Execute callback
        matched.handler(e);
        setLastExecuted(matched);
        return;
      }

      // 3. Fallback: Form input Enter / Shift+Enter traversal (like Tally)
      if (e.key === 'Enter') {
        const active = document.activeElement;
        if (active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) {
          // Skip if it is a text editor textarea
          if (active.tagName === 'TEXTAREA' && !e.ctrlKey) return;
          
          // Find container form or parent grid/layout
          const container = active.closest('form') || active.closest('.glass') || document.body;
          const focusables = Array.from(container.querySelectorAll(
            'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type="submit"]:not([disabled])'
          ));
          
          const index = focusables.indexOf(active);
          if (index !== -1) {
            if (e.shiftKey) {
              // Shift + Enter: Move to previous field
              e.preventDefault();
              const prevInput = focusables[index - 1];
              if (prevInput) prevInput.focus();
            } else {
              // Enter: Move to next field
              e.preventDefault();
              const nextInput = focusables[index + 1];
              if (nextInput) nextInput.focus();
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [activeContexts]);

  const value = {
    activeContexts,
    pushContext,
    popContext,
    setContextActive,
    registerShortcut,
    unregisterShortcut,
    registry: registry.current,
    focusManager: focusManager.current,
    lastPressed,
    lastExecuted,
    
    // Overlays state
    calculatorOpen,
    setCalculatorOpen,
    commandPaletteOpen,
    setCommandPaletteOpen,
    helpOpen,
    setHelpOpen,
    debuggerOpen,
    setDebuggerOpen,
    toggleTheme
  };

  return (
    <KeyboardContext.Provider value={value}>
      {children}
      <CommandPalette />
      <Calculator />
      <HelpSystem />
      <KeyboardDebugger />
    </KeyboardContext.Provider>
  );
}
