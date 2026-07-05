'use client';

import { useEffect } from 'react';
import { useKeyboard } from './KeyboardContext';

/**
 * Custom React hook to dynamically register/unregister key bindings.
 * @param {Array} configs - Array of shortcut configs. Each config should be:
 *   { id, shortcut, handler, description, context, priority, preventDefault }
 * @param {Array} dependencies - Hook dependencies to re-register on updates.
 */
export default function useKeyboardShortcuts(configs, dependencies = []) {
  const { registerShortcut, unregisterShortcut } = useKeyboard();

  useEffect(() => {
    const registeredIds = [];

    configs.forEach((config) => {
      registerShortcut(config);
      registeredIds.push(config.id);
    });

    return () => {
      registeredIds.forEach((id) => {
        unregisterShortcut(id);
      });
    };
  }, dependencies); // eslint-disable-line react-hooks/exhaustive-deps
}
