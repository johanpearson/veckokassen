import { expect, type Page, type Request } from "@playwright/test";

const isLoadingChecked = (request: Request) => request.url().includes("/rest/v1/checked_items") && request.method() === "GET";

/** Call it before the list is opened. The list is fetched once more when the phone hears the household's changes, at any time after the list is shown. */
export async function listening(page: Page) {
  const loading = new Set<Request>();
  let quietSince = Infinity;
  const isDone = (request: Request) => {
    if (loading.delete(request)) quietSince = performance.now();
  };
  page.on("request", (request) => isLoadingChecked(request) && loading.add(request));
  page.on("requestfinished", isDone);
  page.on("requestfailed", isDone);
  const socket = await page.waitForEvent("websocket");
  await socket.waitForEvent("framereceived", ({ payload }) => String(payload).includes("Replication connection established"));
  // Playwright can report the message and the request it leads to in any order, so wait until no more requests come.
  const heardAt = performance.now();
  await expect.poll(() => loading.size === 0 && performance.now() - Math.max(quietSince, heardAt) > 500).toBe(true);
}
