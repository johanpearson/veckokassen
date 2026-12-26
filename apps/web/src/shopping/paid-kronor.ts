/** "109", "24,90" or "1 000 kr". undefined for what cannot be a price. The database has the same limits, see supabase/migrations/20261228100000_corrected_prices.sql. */
export function paidKronor(text: string): number | undefined {
  const amount = text.trim().replace(/\s*kr$/u, "");
  // "5 50" is not 550.
  const isAmount = /^(?:\d{1,4}|1\s000)(?:[.,]\d{1,2})?$/u.test(amount);
  const kronor = isAmount ? Number(amount.replace(/\s/u, "").replace(",", ".")) : 0;
  return kronor > 0 && kronor <= 1000 ? kronor : undefined;
}
