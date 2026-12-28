"use client";

import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-primary" />
          <span className="font-mono text-lg font-semibold tracking-tight text-primary">
            Codexa
          </span>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/login" className="text-[hsl(var(--muted))] hover:text-primary transition-colors">
            Sign in
          </Link>
          <Link href="/register" className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3.5 py-1.5 font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--primary))] hover:text-[hsl(var(--primary-foreground))] transition-colors">
            Get started
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="mb-3 inline-block rounded-md border border-border bg-background px-3 py-1 font-mono text-sm text-[hsl(var(--primary))]">
          Collaborative Cloud IDE
        </p>
        <h1 className="type-4xl sm:type-6xl font-bold tracking-tight text-[hsl(var(--primary))]">
          Build Together. Ship Anywhere.
        </h1>
        <p className="mt-6 type-lg max-w-2xl mx-auto text-[hsl(var(--muted-soft))]">
          Real-time CRDT code editing, isolated container execution, and workspace-level access control—engineered for distributed software teams.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="rounded-md bg-primary py-2.5 px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Open Dashboard
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] py-2.5 px-5 text-sm font-medium text-[hsl(var(--foreground))] hover:border-[hsl(var(--muted))/50] transition-colors"
          >
            Sign In
          </Link>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-4 text-center type-xs text-[hsl(var(--muted))]">
        Codexa Platform — Next.js · Express · Yjs · PostgreSQL · Redis · Docker
      </footer>
    </main>
  )
}
