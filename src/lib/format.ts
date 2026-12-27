/**
 * Display-only rupee formatting. The money engine itself (landed cost,
 * savings, pooling maths) lives in the backend; the frontend only formats
 * integer paise values the API returns. It never calculates prices.
 */

/** ₹15.00 style formatting from integer paise. */
export function formatRupees(paise: number): string {
  if (!Number.isInteger(paise)) throw new Error(`paise must be an integer, got ${paise}`);
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `₹${rupees.toLocaleString("en-IN")}.${String(rest).padStart(2, "0")}`;
}

/** ₹1,100 style whole-rupee formatting; refuses to hide paise. */
export function formatWholeRupees(paise: number): string {
  if (paise % 100 !== 0) return formatRupees(paise);
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
