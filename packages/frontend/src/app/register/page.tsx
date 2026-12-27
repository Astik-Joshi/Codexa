"use client"

import { useState, FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { api, setStoredTokens } from "@/lib/api"

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await api.auth.register({ name, email, password })
      setStoredTokens(res.accessToken, res.refreshToken)
      router.push("/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0d1117] text-[#e6edf3] flex items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-[#30363d] bg-[#161b22] p-6">
        <h1 className="text-xl font-semibold text-white">Create Codexa account</h1>
        <p className="mt-1 text-sm text-[#8b949e]">Start collaborating in real-time workspaces.</p>

        {error && (
          <div className="mt-4 rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-2 text-xs text-[#f85149]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#8b949e] mb-1">Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
              placeholder="Ada Lovelace"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8b949e] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
              placeholder="ada@codexa.dev"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8b949e] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
              placeholder="At least 8 characters"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#238636] py-2 text-sm font-medium text-white hover:bg-[#2ea043] disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#8b949e]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#58a6ff] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}
