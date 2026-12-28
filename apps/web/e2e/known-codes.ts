import { type Account, callSupabase } from "./accounts";

export const get = async ({ token }: Account, path: string) => (await callSupabase(`/rest/v1/${path}`, {}, token)).json();
export const codes = (account: Account) => get(account, "barcodes?select=code,ware&order=code");
