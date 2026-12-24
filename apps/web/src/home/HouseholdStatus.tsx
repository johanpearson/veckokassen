import type { Household } from "../account/household";
import { homeTexts } from "./home.texts";

export type ShownHousehold = Exclude<Household, { kind: "none" }>;

export function HouseholdStatus({ household }: { household: ShownHousehold }) {
  return <output>{household.kind === "found" ? homeTexts.household(household.people) : homeTexts[household.kind]}</output>;
}
