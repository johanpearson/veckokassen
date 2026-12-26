/** "109", "24,90" or "1 000 kr". undefined for what cannot be a price. The database has the same limits, see supabase/migrations/20261228100000_corrected_prices.sql. */
export function paidKronor(text: string): number | undefined {
  const digits = text.replaceAll(/\s|kr/gu, "").replace(",", ".");
  const kronor = /^\d{1,4}(?:\.\d{1,2})?$/u.test(digits) ? Number(digits) : 0;
  return kronor > 0 && kronor <= 1000 ? kronor : undefined;
}
