"use client";

import { forwardRef, type ReactNode } from "react";

export type BadgeVariant = "primary" | "secondary" | "destructive" | "outline";

const variantClasses: Record<BadgeVariant, string> = {
  primary:
    "inline-flex items-center rounded text-xs font-medium bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]",
  secondary:
    "inline-flex items-center rounded text-xs font-medium bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))]",
  destructive:
    "inline-flex items-center rounded text-xs font-medium bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))]",
  outline:
    "inline-flex items-center rounded text-xs font-medium border border-[hsl(var(--border))] text-[hsl(var(--foreground))] bg-transparent",
};

export const Badge = forwardRef<
  HTMLSpanElement,
  { variant?: "primary" | "secondary" | "destructive" | "outline"; className?: string; children?: ReactNode }
>(
  ({ variant = "primary", className = "", children }, ref) => {
    return (
      <span
        ref={ref}
        className={`inline-flex items-center rounded gap-1 ${variantClasses[variant]} ${className}`}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";
