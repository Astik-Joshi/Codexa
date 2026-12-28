/**
 * Startup environment validation. Fails fast when required secrets are
 * missing so the service never boots in an insecure state.
 */

const MIN_SECRET_LENGTH_PRODUCTION = 32

export interface EnvIssue {
  variable: string
  message: string
}

export function collectEnvIssues(env: NodeJS.ProcessEnv = process.env): EnvIssue[] {
  const issues: EnvIssue[] = []
  const isProduction = env.NODE_ENV === "production"

  const jwtSecret = env.JWT_SECRET
  if (!jwtSecret) {
    issues.push({ variable: "JWT_SECRET", message: "is required" })
  } else if (isProduction && jwtSecret.length < MIN_SECRET_LENGTH_PRODUCTION) {
    issues.push({
      variable: "JWT_SECRET",
      message: `must be at least ${MIN_SECRET_LENGTH_PRODUCTION} characters in production`,
    })
  } else if (!isProduction && jwtSecret.length < MIN_SECRET_LENGTH_PRODUCTION) {
    console.warn(
      `[env] JWT_SECRET is shorter than ${MIN_SECRET_LENGTH_PRODUCTION} characters; use a strong secret outside development`
    )
  }

  if (!env.JWT_REFRESH_SECRET && !env.JWT_SECRET) {
    issues.push({
      variable: "JWT_REFRESH_SECRET",
      message: "is required unless JWT_SECRET is set (refresh tokens fall back to JWT_SECRET)",
    })
  }

  return issues
}

export function validateEnvOrExit(env: NodeJS.ProcessEnv = process.env): void {
  const issues = collectEnvIssues(env)
  if (issues.length === 0) {
    return
  }

  for (const issue of issues) {
    console.error(`[env] ${issue.variable} ${issue.message}`)
  }
  console.error("[env] Refusing to start until required environment variables are configured.")
  process.exit(1)
}
