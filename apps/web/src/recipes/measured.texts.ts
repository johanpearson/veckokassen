import type { Unit } from "@veckokassen/domain";
import { type Quantity, quantityText, unitText } from "./quantity.texts";

/** What a spoon, a measure or a knife can do. */
const steps: Partial<Record<Unit, number>> = { msk: 0.25, tsk: 0.25, dl: 0.25, st: 0.5, klyfta: 0.5 };
const parts: Partial<Record<number, string>> = { 0.25: "¼", 0.5: "½", 0.75: "¾" };

const nearest = (amount: number, step: number) => Math.max(step, Math.round(amount / step) * step);

/** Thirds do not add up exactly. */
export function isRounded({ amount, unit }: Quantity): boolean {
  const step = unit && steps[unit];
  return Boolean(amount && step && Math.abs(nearest(amount, step) - amount) > 0.001);
}

/** "ca ½ msk" for 0.6, and "½ msk" for 0.5. Only for who cooks: the list, the price and the nutrition have the exact amount. */
export function measuredText({ amount, unit }: Quantity): string {
  const step = unit && steps[unit];
  if (!amount || !step) return quantityText({ amount, unit });
  const near = nearest(amount, step);
  return `${isRounded({ amount, unit }) ? "ca " : ""}${Math.floor(near) || ""}${parts[near % 1] ?? ""} ${unitText(near, unit)}`;
}
