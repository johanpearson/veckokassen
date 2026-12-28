import type { Nutrients } from "@veckokassen/domain";

/** "2 tsk torkad oregano och 2 msk kalvfond" */
const list = new Intl.ListFormat("sv-SE");
const whole = (value: number, unit: string) => `${value.toLocaleString("sv-SE", { maximumFractionDigits: 0 })} ${unit}`;

export const nutritionTexts = {
  title: "Näring per portion",
  values: ({ kcal, protein, fat, carbohydrates, fiber }: Nutrients) =>
    [
      ["Energi", whole(kcal, "kcal")],
      ["Protein", whole(protein, "g")],
      ["Fett", whole(fat, "g")],
      ["Kolhydrater", whole(carbohydrates, "g")],
      ["Fiber", whole(fiber, "g")],
    ] as const,
  counted: "Appen har räknat ut värdena från ingredienserna. De är ungefärliga.",
  similar: (rows: readonly { readonly row: string; readonly to: string }[]) => `Räknat som liknande vara: ${list.format(rows.map(({ row, to }) => `${row} (${to})`))}.`,
  leftOut: (rows: readonly string[]) => `Inte medräknat: ${list.format(rows)}.`,
  unknown: (rows: readonly string[]) => `Näringen går inte att räkna ut. Appen är osäker på: ${list.format(rows)}.`,
  source: "Näringsvärden från Livsmedelsverket",
  license: "Licens CC BY 4.0",
};
