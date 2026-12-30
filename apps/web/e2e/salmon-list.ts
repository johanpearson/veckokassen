import { expect, type Page } from "@playwright/test";
import { type Account, callSupabase, createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe } from "./choose-recipe";
import { openList } from "./open-list";

/** With a right check digit, since a reader refuses others. */
export const salmon = "7310000000010";
/** Of a ware that is not on the list. */
export const crispbread = "7310000000024";
export const basket = (page: Page) => page.getByRole("main").getByRole("status");
/** As when the household has chosen the product. */
async function link({ token }: Account, { store_id, ware, gtin }: { store_id: string; ware: string; gtin: string }) {
  const product = { id: gtin, gtin, name: ware, brand: null, amount: 600, unit: "g", isForSale: true };
  const row = { chain: "ica", store_id, ware, hits: [product], is_reviewed: true, product };
  expect((await callSupabase("/rest/v1/store_wares", { method: "POST", body: JSON.stringify(row) }, token)).ok).toBe(true);
}
/** They are fetched last. */
export const codesOnPhone = (page: Page) => page.waitForFunction(() => JSON.parse(localStorage.getItem("veckokassen-list") ?? "{}").codes);
/** Salmon and rice, with a price in the store and the code of the chosen product. */
export async function openListWithSalmon(page: Page) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g laxfilé", "2 dl ris"]);
  const store = await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "laxfilé", size: [600, "g"], price: 89 }]);
  await link(account, { store_id: store, ware: "laxfilé", gtin: salmon });
  await openList(page, account, "ICA Exempel");
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await codesOnPhone(page);
  return account;
}
