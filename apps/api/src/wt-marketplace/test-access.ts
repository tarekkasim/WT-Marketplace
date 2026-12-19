// Only opted-in synthetic identities; no real user data on this deployment.
export function allowedTestEmail(email: unknown): boolean {
  if(typeof email!=="string" || !/^wt-test-[a-z0-9._-]+@example\.invalid$/i.test(email))return false
  return (process.env.WT_MARKETPLACE_ACCOUNT_TEST_EMAILS || "").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase())
}
