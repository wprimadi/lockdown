/*!
 * LOCKDOWN - Log Obfuscation & Console Kill-switch with Devtools Override Warning Network
 *
 * Lightweight JavaScript library to secure your website by blocking DevTools access,
 * disabling context menu, shortcuts, text copy/cut/select, and more.
 * Built for front-end security hardening.
 *
 * Author: Wahyu Primadi
 * Email: saya@wahyuprimadi.com
 * Website: https://wahyuprimadi.com
 *
 * © 2025 Wahyu Primadi. All rights reserved.
 */

// LOCKDOWN.js

// var (not const) so the global survives being loaded through eval in lockdown.min.enc.js.
var lockdown = (function () {
    'use strict';

    let config = {
      redirectUrl: '',
      disableContextMenu: true,
      disableShortcuts: true,
      disableTextCopy: true,
      disableTextCut: true,
      disableTextSelection: true,
      disableMouseDown: true,
      disableDevTools: true
    };

    let initialized = false;
    let devToolsOpen = false;

    // Form fields must stay focusable and selectable, otherwise the page becomes unusable.
    function isEditable(target) {
      return !!(target && target.closest && target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
    }

    function activateForbidden() {
      if (config.redirectUrl) {
        window.location.href = config.redirectUrl;
      } else {
        console.warn('DevTools opened!');
      }
    }

    function detectDevTools() {
      // shortcut: size-based heuristic misses undocked DevTools and can false-positive on browser zoom or side panels.
      setInterval(() => {
        const threshold = 160;
        const isOpen = (
          window.outerWidth - window.innerWidth > threshold ||
          window.outerHeight - window.innerHeight > threshold
        );

        // Fire once per open, not every tick.
        if (isOpen && !devToolsOpen) {
          activateForbidden();
        }
        devToolsOpen = isOpen;
      }, 1000);
    }

    function isBlockedShortcut(e) {
      // e.code is layout-stable; on macOS e.key with Option held is a composed glyph (e.g. "ˆ"), not the letter.
      const code = e.code || '';
      const key = (e.key || '').toLowerCase();
      const letter = code.indexOf('Key') === 0 ? code.slice(3).toLowerCase() : key;

      return (
        key === 'f12' || code === 'F12' ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(letter)) ||
        (e.metaKey && e.shiftKey && letter === 'c') ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(letter)) ||
        (e.ctrlKey && !e.shiftKey && !e.altKey && letter === 'u')
      );
    }

    function blockShortcuts() {
      window.addEventListener('keydown', function (e) {
        if (isBlockedShortcut(e)) {
          e.preventDefault();
        }
      });
    }

    function preventDefaultAction(eventType, allowEditable) {
      document.addEventListener(eventType, function (e) {
        if (allowEditable && isEditable(e.target)) return;
        e.preventDefault();
      });
    }

    return {
      init: function (options = {}) {
        if (initialized) return;
        initialized = true;

        // Accept the old misspelled option name for backward compatibility.
        if (options.disableShorcuts !== undefined && options.disableShortcuts === undefined) {
          options = { ...options, disableShortcuts: options.disableShorcuts };
        }
        config = { ...config, ...options };

        if (config.disableDevTools) {
          detectDevTools();
        }

        if (config.disableContextMenu) {
          preventDefaultAction('contextmenu', false);
        }

        if (config.disableShortcuts) {
          blockShortcuts();
        }

        if (config.disableTextCopy) {
          preventDefaultAction('copy', false);
        }

        if (config.disableTextCut) {
          preventDefaultAction('cut', false);
        }

        if (config.disableTextSelection) {
          preventDefaultAction('selectstart', true);
        }

        if (config.disableMouseDown) {
          preventDefaultAction('mousedown', true);
        }
      }
    };
})();

if (typeof module === 'object' && module.exports) {
  module.exports = lockdown;
}
