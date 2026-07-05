'use client';

export class FocusManager {
  constructor() {
    this.history = [];
  }

  // Push current focused element to stack and focus target
  pushAndFocus(targetElement) {
    if (typeof document === 'undefined') return;
    
    const active = document.activeElement;
    if (active && active !== document.body) {
      this.history.push(active);
    }
    
    if (targetElement) {
      setTimeout(() => {
        targetElement.focus();
      }, 50);
    }
  }

  // Pop previous element from stack and restore focus
  popAndRestore() {
    if (typeof document === 'undefined') return;
    if (this.history.length === 0) return;
    
    const prev = this.history.pop();
    if (prev && typeof prev.focus === 'function') {
      setTimeout(() => {
        prev.focus();
      }, 50);
    }
  }

  // Trap focus inside a modal/container element on Tab/Shift+Tab
  trapFocus(e, container) {
    if (!container) return;

    // Find focusable elements
    const focusableSelector = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex="0"], [contenteditable]';
    const focusables = Array.from(container.querySelectorAll(focusableSelector));
    
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.key === 'Tab') {
      if (e.shiftKey) {
        // Shift + Tab: wrap around from first to last
        if (document.activeElement === first) {
          last.focus();
          e.preventDefault();
        }
      } else {
        // Tab: wrap around from last to first
        if (document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    }
  }
}
