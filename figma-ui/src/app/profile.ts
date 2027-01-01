import type { Profile } from "./store";
const customerGoal =
  /\b(?:customers?|buyers?|clients?|leads?|more sales|sell more)\b|ग्राहक|खरीदार/i;
const supplierGoal =
  /\b(?:suppliers?|vendors?|wholesalers?|manufacturers?|buy better)\b|आपूर्तिकर्ता/i;
export function clarifyAim(profile: Profile) {
  if (profile.confirmedAim) return false;
  const { need = "" } = profile.fields;
  return (
    (["Find suppliers", "Buy better"].includes(profile.aim) && customerGoal.test(need)) ||
    (["Find customers", "Sell more"].includes(profile.aim) &&
      supplierGoal.test(need) &&
      !customerGoal.test(need))
  );
}
export function greeting(profile: Profile) {
  const offer = profile.fields.offer
    ?.trim()
    .replace(/^(?:i|we)\s+(?:sell|make|offer|provide|build|supply)\s+/i, "")
    .replace(/[.?!]+$/, "");
  const subject =
    offer && offer.length < 74 && !/[!?;\n]|\b(i|we|my|our|want|need)\b/i.test(offer) ? offer : "";
  const goal = profile.aim;
  if (goal === "Other")
    return `Your team is ready to help. Your aim: ${profile.fields.otherAim || "Not told yet"}`;
  if (goal === "Find customers" && subject)
    return `Your team is ready to find customers for ${subject}.`;
  if (goal === "Find suppliers" && subject)
    return `You offer ${subject}. Let’s find suppliers for your business.`;
  return `${subject ? `You offer ${subject}. ` : ""}Your team is ready to ${goal.toLowerCase()}.`;
}
export function numericError(fields: Record<string, string>) {
  const qty = fields.quantity?.trim(),
    unit = fields.unit?.trim();
  if (qty && !/^[1-9]\d{0,8}$/.test(qty))
    return "Enter a positive whole quantity. Put the unit in its own field.";
  if (qty && !unit) return "Add the unit for your quantity, such as boxes or metres.";
  if (unit && !qty) return "Enter a quantity for this unit.";
  if (unit && !/^\p{L}[\p{L}\p{M} ./-]*$/u.test(unit))
    return "Use words for the unit, such as pieces or kg.";
  for (const key of ["ceiling", "margin", "price"]) {
    const n = fields[key]?.trim();
    if (
      n &&
      (!/^\d{1,10}(?:\.\d{1,2})?$/.test(n) ||
        (key === "margin" ? Number(n) > 100 : Number(n) === 0))
    )
      return `Enter a valid ${key === "margin" ? "margin from 0 to 100" : key === "price" ? "unit price" : "private price ceiling"} with up to two decimal places.`;
  }
  return "";
}
