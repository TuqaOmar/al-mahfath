import { useEffect } from 'react';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]):not([type="file"]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard focus for an open dialog: focus moves into it on open (to `initialRef`, else
 * the first focusable element, else the container), Tab and Shift+Tab stay inside, and
 * focus returns to whatever opened it on close. Pair with useDialogDismiss for Escape.
 * (QA 2026-11-29 F2; AuthModal found on the 2026-12-02 re-check)
 */
export const useDialogFocus = (active, containerRef, initialRef) => {
  useEffect(() => {
    if (!active) return undefined;
    const opener = document.activeElement;
    const visibleFocusable = () => containerRef.current
      ? [...containerRef.current.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null)
      : [];

    // Wait a frame so the dialog (and any entry animation) has rendered.
    const focusTimer = setTimeout(() => {
      const target = initialRef?.current || visibleFocusable()[0] || containerRef.current;
      target?.focus();
    }, 0);

    const trapTab = (e) => {
      if (e.key !== 'Tab' || !containerRef.current) return;
      const focusable = visibleFocusable();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = containerRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trapTab);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', trapTab);
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
};
