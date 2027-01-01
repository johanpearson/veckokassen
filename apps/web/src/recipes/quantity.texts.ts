import type { Unit } from "@veckokassen/domain";

const plurals: Partial<Record<Unit, string>> = {
  burk: "burkar",
  förpackning: "förpackningar",
  klyfta: "klyftor",
  kruka: "krukor",
  knippe: "knippen",
  näve: "nävar",
  skiva: "skivor",
  kvist: "kvistar",
  stjälk: "stjälkar",
  bit: "bitar",
  nypa: "nypor",
};

export interface Quantity {
  readonly amount: number | null;
  readonly unit: Unit | null;
}

export const unitText = (amount: number, unit: Unit) => (amount > 1 && plurals[unit]) || unit;

/** "2 klyftor", "0,5 dl". Empty without an amount. */
export function quantityText({ amount, unit }: Quantity): string {
  if (!amount || !unit) return "";
  return `${amount.toLocaleString("sv-SE", { useGrouping: false, maximumFractionDigits: 2 })} ${unitText(amount, unit)}`;
}
