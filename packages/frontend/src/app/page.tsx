import Link from "next/link"

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0d1117] text-[#e6edf3] flex flex-col justify-between">
      <header className="border-b border-[#30363d] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#58a6ff]" />
          <span className="font-mono text-lg font-semibold tracking-tight">Codexa</span>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/login" className="text-[#8b949e] hover:text-[#e6edf3] transition-colors">
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-md bg-[#238636] px-3.5 py-1.5 font-medium text-white hover:bg-[#2ea043] transition-colors"
          >
            Get started
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="mb-3 inline-block rounded-full border border-[#30363d] bg-[#161b22] px-3 py-1 font-mono text-xs text-[#58a6ff]">
          Collaborative Cloud IDE
        </p>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
          Build Together. Ship Anywhere.
        </h1>
        <p className="mt-6 text-lg text-[#8b949e] max-w-2xl mx-auto">
          Real-time CRDT code editing, isolated container execution, and workspace-level access
          control—engineered for distributed software teams.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="rounded-md bg-[#1f6feb] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#388bfd] transition-colors"
          >
            Open Dashboard
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-[#30363d] bg-[#161b22] px-5 py-2.5 text-sm font-medium text-[#e6edf3] hover:border-[#8b949e] transition-colors"
          >
            Sign In
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#30363d] px-6 py-4 text-center text-xs text-[#8b949e]">
        Codexa Platform — Next.js · Express · Yjs · PostgreSQL · Redis · Docker
      </footer>
    </main>
  )
}
