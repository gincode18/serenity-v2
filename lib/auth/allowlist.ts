const raw = process.env.ALLOWED_EMAILS ?? "";
const allowed = new Set(
  raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export function isEmailAllowed(email: string): boolean {
  if (allowed.size === 0) return false;
  return allowed.has(email.trim().toLowerCase());
}
