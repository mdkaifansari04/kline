// All money is stored as integer paise. Never use floats for stored money.
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatINR(paise: number) {
  return inr.format(paise / 100);
}

/** "8499" or "8499.50" (rupees, typed by an admin) to integer paise. Returns null if invalid. */
export function rupeesToPaise(input: string): number | null {
  const s = input.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function paiseToRupeesString(paise: number) {
  return (paise / 100).toFixed(2);
}
