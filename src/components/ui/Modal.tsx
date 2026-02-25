"use client";

import { useEffect, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({
  open,
  title,
  onClose,
  children,
  className,
}: ModalProps): JSX.Element | null {
  useEffect(() => {
    if (!open) {
      return;
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="bg-text/40 fixed inset-0 z-50 flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
    >
      <div
        className={cn("border-border bg-surface w-full max-w-lg rounded-xl border p-6", className)}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-text text-xl font-semibold">{title ?? "Dialog"}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-textMuted hover:bg-muted hover:text-text rounded-md px-2 py-1 text-sm"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
