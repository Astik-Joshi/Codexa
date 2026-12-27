import { chromium } from "playwright"

const FRONTEND_URL = "http://localhost:3006"
const API_URL = "http://localhost:3005"

async function main() {
  const healthRes = await fetch(`${API_URL}/health`)
  if (!healthRes.ok) throw new Error(`API health check failed: ${healthRes.status}`)
  console.log("[E2E] API /health OK")

  const browser = await chromium.launch({ headless: true })
  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  const pageA = await ctxA.newPage()
  const pageB = await ctxB.newPage()

  const pageErrors = []
  pageA.on("pageerror", (err) => pageErrors.push(err.message))
  pageB.on("pageerror", (err) => pageErrors.push(err.message))

  // 1. Register User A
  const emailA = `e2e-a-${Date.now()}@codexa.dev`
  await pageA.goto(`${FRONTEND_URL}/register`, { waitUntil: "networkidle" })
  await pageA.fill('input[placeholder="Ada Lovelace"]', "User A")
  await pageA.fill('input[placeholder="ada@codexa.dev"]', emailA)
  await pageA.fill('input[placeholder="At least 8 characters"]', "StrongPassword123!")
  await pageA.click('button[type="submit"]')
  await pageA.waitForURL("**/dashboard", { timeout: 10000 })
  console.log("[E2E] User A registered -> Dashboard OK")

  // 2. Create Workspace & Document
  await pageA.fill('input[placeholder="New workspace name"]', "Collab Workspace")
  await pageA.click('button:has-text("Create Workspace")')
  await pageA.waitForURL("**/workspaces/**", { timeout: 10000 })

  await pageA.fill('input[placeholder*="New file name"]', "collab.js")
  await pageA.click('button:has-text("New Document")')
  await pageA.waitForURL("**/editor/**", { timeout: 10000 })
  const editorUrl = pageA.url()
  console.log("[E2E] Document created -> Editor OK:", editorUrl)

  // 3. Open same document in Browser B
  await pageB.goto(editorUrl, { waitUntil: "networkidle" })
  await pageA.waitForFunction(
    () => document.querySelector('[data-testid="collab-status"]')?.textContent === "Connected",
    { timeout: 10000 }
  )
  await pageB.waitForFunction(
    () => document.querySelector('[data-testid="collab-status"]')?.textContent === "Connected",
    { timeout: 10000 }
  )
  console.log("[E2E] Both browsers connected to Yjs WebSocket OK")

  // 4. Two-browser live Yjs collaboration
  await pageA.fill('textarea[aria-label="Code Editor"]', "console.log('collab_live_ok')")
  await pageB.waitForFunction(
    () =>
      document.querySelector('textarea[aria-label="Code Editor"]')?.value ===
      "console.log('collab_live_ok')",
    { timeout: 10000 }
  )
  console.log("[E2E] Live Yjs sync Browser A -> Browser B OK")

  // 5. Real Docker Code Execution from Browser B
  await pageB.click('button:has-text("Run Code")')
  await pageB.waitForFunction(
    () => document.querySelector("pre")?.textContent?.includes("collab_live_ok"),
    { timeout: 15000 }
  )
  console.log("[E2E] Real Docker execution from Browser B OK")

  // 6. Reload Browser A and verify Yjs state restored
  await pageA.reload({ waitUntil: "networkidle" })
  await pageA.waitForFunction(
    () =>
      document.querySelector('textarea[aria-label="Code Editor"]')?.value ===
      "console.log('collab_live_ok')",
    { timeout: 10000 }
  )
  console.log("[E2E] Reload persistence & Yjs recovery OK")

  // 7. Sign out
  await pageA.goto(`${FRONTEND_URL}/dashboard`, { waitUntil: "networkidle" })
  await pageA.click('button:has-text("Sign out")')
  await pageA.waitForURL("**/login", { timeout: 10000 })
  console.log("[E2E] Sign out -> Login OK")

  await browser.close()

  if (pageErrors.length > 0) {
    throw new Error(`Uncaught page errors: ${pageErrors.join("; ")}`)
  }
  console.log("[E2E] ALL 2-BROWSER + DOCKER PLAYWRIGHT CHECKS PASSED (0 page errors)")
}

main().catch((err) => {
  console.error("[E2E] FAILED:", err)
  process.exit(1)
})
