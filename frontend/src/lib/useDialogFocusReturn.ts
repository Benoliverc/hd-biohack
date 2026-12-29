"use client";

import { useEffect, useRef } from "react";

/** Remember the element focused before a dialog/sheet opened and restore focus on close. */
export function useDialogFocusReturn(open: boolean): void {
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const active = typeof document !== "undefined" ? document.activeElement : null;
      prevFocusRef.current = active instanceof HTMLElement ? active : null;
      wasOpenRef.current = true;
      return;
    }
    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = prevFocusRef.current;
      prevFocusRef.current = null;
      if (target && target.isConnected) {
        target.focus();
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (!wasOpenRef.current) return;
      const target = prevFocusRef.current;
      prevFocusRef.current = null;
      wasOpenRef.current = false;
      if (target && target.isConnected) {
        target.focus();
      }
    };
  }, []);
}
