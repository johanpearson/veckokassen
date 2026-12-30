// Accounts and households in the local Supabase, see playwright.config.ts.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";

export const newEmail = () => `${randomUUID()}@example.test`;
export const password = "tio tecken eller mer";

const { VITE_SUPABASE_URL: supabaseUrl = "", VITE_SUPABASE_KEY: publicKey = "" } = process.env;

/** Calls Supabase the way anyone on the internet can. */
export const callSupabase = (path: string, init: RequestInit = {}, token?: string) =>
  fetch(`${supabaseUrl}${path}`, {
    ...init,
    headers: { apikey: publicKey, "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
  });

export async function createAccount() {
  const email = newEmail();
  const response = await callSupabase("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  const { access_token: token, refresh_token: refreshToken, user }: { access_token: string; refresh_token: string; user: { id: string } } = await response.json();
  return { email, token, refreshToken, id: user.id };
}

/** Not through npx, which takes 0.3 seconds more each time. Almost every test comes here. */
const supabaseCli = fileURLToPath(new URL("../../../node_modules/.bin/supabase", import.meta.url));
/** Takes SQL, or "--file" and the path of a file with it. */
export const runSql = (...sql: string[]) => execFileSync(supabaseCli, ["db", "query", ...sql], { stdio: "pipe" });

/** Runs the same script as docs/SETUP.md tells the owner to run. */
function runScript(name: string, account: { id: string }) {
  const script = readFileSync(new URL(`../../../supabase/scripts/${name}.sql`, import.meta.url), "utf8");
  runSql(script.replace(/^--.*\n/gm, "").replace("DITT-KONTO-ID", account.id));
}
export const createHousehold = (account: { id: string }) => runScript("create-household", account);
export const letRunApp = (account: { id: string }) => runScript("set-app-runner", account);

export const callFunction = async (name: string, { token }: { token: string }, body = {}) => (await callSupabase(`/rest/v1/rpc/${name}`, { method: "POST", body: JSON.stringify(body) }, token)).json();

export const acceptInvite = async (account: { token: string }, code: string) => expect(await callFunction("accept_invite", account, { code })).toBe("joined");

/** The app asks everyone who joins. Here they have already answered. */
export const chooseStartTab = async (account: { token: string }, tab: "home" | "list") => expect(await callFunction("save_my_start_tab", account, { start_tab: tab })).toBe(true);

/** For an account that was invited to a household of its own. "left" when nothing but the first question was answered, and null as for a household from before the guide. */
export const leaveGuide = async ({ token }: { token: string }, guide: "left" | null) =>
  expect((await callSupabase("/rest/v1/households?guide=not.is.null", { method: "PATCH", body: JSON.stringify({ guide }) }, token)).ok).toBe(true);

export async function createAccountInHouseholdOf(member: { token: string }) {
  const account = await createAccount();
  const { code } = await callFunction("create_invite", member);
  await acceptInvite(account, code);
  await chooseStartTab(account, "home");
  return account;
}

export async function createAccountWithHousehold() {
  const account = await createAccount();
  createHousehold(account);
  return account;
}

export type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;

export async function fillAndSignIn(page: Page, account: { email: string }) {
  await page.getByLabel("E-postadress").fill(account.email);
  await page.getByLabel("Lösenord").fill(password);
  await page.getByRole("button", { name: "Logga in" }).click();
}

/** The way between the main screens. Only for an account with a household. */
export const tabs = (page: Page) => page.getByRole("navigation", { name: "Flikar" });
/** The dock is hidden while someone writes, so the keyboard is closed first. */
export async function openTab(page: Page, name: "Hem" | "Recept" | "Lista" | "Hushåll") {
  await page.locator(":root").evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await tabs(page).getByRole("link", { name }).click();
}

/** The app reloads the page itself, after "Logga in" is already shown. A page that is opened before that is done stops the other. */
export async function signOut(page: Page) {
  await openTab(page, "Hushåll");
  await page.getByRole("link", { name: "Min profil" }).click();
  const reloadedByApp = page.waitForEvent("load");
  await page.getByRole("button", { name: "Logga ut" }).click();
  await reloadedByApp;
  await expect(page.getByRole("heading")).toHaveText("Logga in");
}

/** At Planera, where most of the tests start. */
export async function signIn(page: Page, account: { email: string }, path = "planera") {
  await page.goto(path);
  await fillAndSignIn(page, account);
  await expect(page.getByRole("button", { name: "Logga ut" }).or(tabs(page)).first()).toBeVisible();
}
