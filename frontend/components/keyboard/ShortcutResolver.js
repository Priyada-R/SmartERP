'use client';

// Context priority weights
const CONTEXT_PRIORITIES = {
  MODAL: 90,
  COMMAND_PALETTE: 85,
  DROPDOWN: 80,
  DRAWER: 75,
  TABLE: 70,
  FORM: 65,
  // Screen-specific contexts
  HOME: 50,
  LEDGER: 50,
  INVENTORY: 50,
  VOUCHER: 50,
  BILLING: 50,
  CUSTOMER: 50,
  SUPPLIER: 50,
  REPORTS: 50,
  SEARCH: 50,
  // Global base context
  GLOBAL: 10
};

export class ShortcutResolver {
  static resolve(matches) {
    if (matches.length === 0) return null;
    
    // Sort matches:
    // 1. Higher context priority (e.g. MODAL (90) beats GLOBAL (10))
    // 2. If same context priority, sort by shortcut's own priority score (higher first)
    const sorted = [...matches].sort((a, b) => {
      const aContextPriority = CONTEXT_PRIORITIES[a.context] || 30; // default 30 if unrecognized
      const bContextPriority = CONTEXT_PRIORITIES[b.context] || 30;
      
      if (aContextPriority !== bContextPriority) {
        return bContextPriority - aContextPriority;
      }
      
      return b.priority - a.priority;
    });

    return sorted[0];
  }
}
