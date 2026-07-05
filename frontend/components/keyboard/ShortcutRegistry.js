'use client';

// Normalize keydown events to a standard string representation, e.g., "Ctrl+Shift+P", "Alt+L", "ArrowUp", "F4".
export function getShortcutString(e) {
  const parts = [];

  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey && e.key !== 'Shift') parts.push('Shift');

  // Skip modifier keys themselves
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
    return '';
  }

  let keyName = e.key;

  // Normalize key names
  if (keyName === ' ') keyName = 'Space';
  else if (keyName === 'Escape') keyName = 'Esc';
  else if (keyName === 'ArrowUp') keyName = 'ArrowUp';
  else if (keyName === 'ArrowDown') keyName = 'ArrowDown';
  else if (keyName === 'ArrowLeft') keyName = 'ArrowLeft';
  else if (keyName === 'ArrowRight') keyName = 'ArrowRight';

  // Capitalize alphabetical characters for standardization
  if (keyName.length === 1 && keyName >= 'a' && keyName <= 'z') {
    keyName = keyName.toUpperCase();
  }

  parts.push(keyName);
  return parts.join('+');
}

export class ShortcutRegistry {
  constructor() {
    this.shortcuts = new Map(); // id -> config
  }

  register(config) {
    const { id, shortcut, handler, description, context = 'GLOBAL', priority = 1, preventDefault = true } = config;
    if (!id || !shortcut || !handler) {
      console.warn('Invalid shortcut registration:', config);
      return;
    }
    
    // Support multiple key bindings by splitting on commas, e.g., "Ctrl+/,F11"
    const bindings = shortcut.split(',').map(s => s.trim());
    
    this.shortcuts.set(id, {
      id,
      bindings,
      handler,
      description,
      context,
      priority,
      preventDefault
    });
  }

  unregister(id) {
    this.shortcuts.delete(id);
  }

  // Get matching shortcuts for a normalized shortcut string
  getMatching(shortcutStr, activeContexts) {
    const matches = [];
    
    for (const config of this.shortcuts.values()) {
      if (config.bindings.includes(shortcutStr)) {
        // If context matches active contexts
        if (activeContexts.has(config.context)) {
          matches.push(config);
        }
      }
    }
    
    return matches;
  }

  getAll() {
    return Array.from(this.shortcuts.values());
  }
}
