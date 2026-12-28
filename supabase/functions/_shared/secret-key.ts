/** The key with full access. Supabase gives its functions every secret key of the project. CLAUDE.md says which functions may use it. */
export function secretKeyIn(secretKeys: string | undefined): string {
  const [key] = Object.values<string>(JSON.parse(secretKeys ?? "{}"));
  if (!key) throw new Error("SUPABASE_SECRET_KEYS has no key");
  return key;
}
