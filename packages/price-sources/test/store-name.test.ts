import { expect, test } from "vitest";
import { storeName } from "../src/store-name.ts";

test("BR-6-A kedjan skrivs först när butikens namn saknar den", () => {
  expect(storeName({ chain: "citygross", name: "Exempelstad" })).toBe("City Gross Exempelstad");
  expect(storeName({ chain: "lidl", name: "Exempelvägen 1" })).toBe("Lidl Exempelvägen 1");
});

test("BR-6-A ett namn som redan har kedjan ändras inte, var den än står", () => {
  expect(storeName({ chain: "ica", name: "ICA Supermarket Exempelstad" })).toBe("ICA Supermarket Exempelstad");
  expect(storeName({ chain: "coop", name: "Coop Exempelstad" })).toBe("Coop Exempelstad");
  expect(storeName({ chain: "coop", name: "Stora Coop Exempelstad" })).toBe("Stora Coop Exempelstad");
  expect(storeName({ chain: "citygross", name: "CITY GROSS Exempelstad" })).toBe("CITY GROSS Exempelstad");
});

test("BR-6-A kedjans bokstäver inne i ett annat ord räknas inte som kedjans namn", () => {
  expect(storeName({ chain: "ica", name: "Exempelboden Monica" })).toBe("ICA Exempelboden Monica");
});
