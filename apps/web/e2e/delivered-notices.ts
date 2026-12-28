import type { BrowserContext, Page } from "@playwright/test";

/** As when the push service hands over a notice. */
async function deliver(page: Page, notice: object) {
  const session = await page.context().newCDPSession(page);
  const registrationId = new Promise<string>((resolve) => session.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => registrations[0] && resolve(registrations[0].registrationId)));
  await session.send("ServiceWorker.enable");
  await session.send("ServiceWorker.deliverPushMessage", { origin: new URL(page.url()).origin, registrationId: await registrationId, data: JSON.stringify(notice) });
}

/** The parts of the service worker that the test looks at. The test browser may not show notices, so shown has what it was asked to show. */
interface Worker {
  shown: string[];
  data: unknown;
  readonly registration: { showNotification: (title: string, options: { readonly body: string; readonly data: unknown }) => Promise<void> };
}

/** Catches the notices that the service worker shows, and presses them. */
export async function noticesOn(page: Page, context: BrowserContext) {
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  const [worker] = context.serviceWorkers();
  if (!worker) throw new Error("the app has no service worker");
  await worker.evaluate(() => {
    const self = globalThis as unknown as Worker;
    self.shown = [];
    self.registration.showNotification = async (heading, { body, data }) => {
      self.shown.push(`${heading} | ${body}`);
      self.data = data;
    };
  });
  return {
    deliver: (notice: object) => deliver(page, notice),
    shown: () => worker.evaluate(() => (globalThis as unknown as Worker).shown),
    press: () =>
      worker.evaluate(() => {
        const self = globalThis as unknown as Worker;
        const notification = { data: self.data, close: () => self.shown.pop() };
        dispatchEvent(Object.assign(new Event("notificationclick"), { notification, waitUntil: () => {} }));
      }),
  };
}
