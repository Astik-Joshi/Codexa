"use client";

import { forwardRef, type ReactNode } from "react";
import { useState } from "react";

export type DialogVariant = "default" | "warning";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  variant?: DialogVariant;
  confirmText?: string;
  confirmAction?: () => void;
}

const variantClasses: Record<DialogVariant, string> = {
  default:
    "fixed inset-0 z-50 items-center justify-center gap-4 bg-black/50 backdrop-blur-xl",
  warning:
    "fixed inset-0 z-50 items-center justify-center gap-4 bg-black/50 backdrop-blur-xl",
};

const buttonVariantClasses: Record<DialogVariant, string> = {
  default: "bg-primary hover:bg-[hsl(var(--primary-hover))] text-primary-foreground",
  warning: "bg-destructive hover:bg-[hsl(var(--destructive)/0.9)] text-destructive-foreground",
};

export const Dialog = forwardRef<
  HTMLDivElement,
  { open: boolean; onClose: () => void; title?: string; children?: ReactNode; variant?: DialogVariant; confirmText?: string; confirmAction?: () => void }
>(
  ({ open, onClose, title, children, variant = "default", confirmText = "Confirm", confirmAction }, ref) => {
    return (
      <div
        ref={ref}
        className={variantClasses[variant]}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[hsl(var(--surface))] rounded-lg border border-[hsl(var(--border))] w-full max-w-md p-6 transform scale-95 opacity-100 transition-all duration-200" onClick={(e) => e.stopPropagation()}>
          {title && (
            <h2 id="dialog-title" className="mb-4 text-lg font-semibold text-[hsl(var(--foreground))]">
              {title}
            </h2>
          )}
          {children}
          {variant !== "warning" && (
            <div className="mt-6 flex gap-2 justify-end">
              <button
                className={`${buttonVariantClasses[variant]} px-4 py-2 rounded text-sm`}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className={`${buttonVariantClasses[variant]} px-4 py-2 rounded text-sm`}
                onClick={() => confirmAction && confirmAction()}
              >
                {confirmText}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);

Dialog.displayName = "Dialog";
