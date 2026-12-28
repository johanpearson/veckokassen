import { expect } from "@playwright/test";
import { type Account, callSupabase } from "./accounts";

export const remember = async ({ token }: Account, change: { code: string; ware: string }) => expect((await callSupabase("/rest/v1/barcodes", { method: "POST", body: JSON.stringify(change) }, token)).ok).toBe(true);
