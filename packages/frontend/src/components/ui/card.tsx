"use client"

import { forwardRef, type ReactNode } from "react"

export interface CardProps {
  className?: string
  children?: ReactNode
}

export const Card = forwardRef<
  HTMLDivElement,
  CardProps
>(({ children, className = "", ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={`rounded-lg bg-[hsl(var(--surface))] border border-[hsl(var(--border))] shadow-[var(--shadow-sm)] transition-all duration-150 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
})

Card.displayName = "Card"