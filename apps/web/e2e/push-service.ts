import type { Page } from "@playwright/test";

const subscriptionKey = "test-subscription";

/** The test browser has no push service, so this stands in for it. answer is what the person says when the phone asks. */
export async function usePushService(page: Page, answer: NotificationPermission = "granted") {
  await page.addInitScript(([said, saved]) => {
    const subscription = (endpoint: string) => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "p".repeat(87), auth: "a".repeat(22) } }), unsubscribe: async () => (localStorage.removeItem(saved), true) });
    const read = () => localStorage.getItem(saved);
    Object.defineProperty(Notification, "permission", { get: () => localStorage.getItem("test-permission") ?? "default" });
    Notification.requestPermission = async () => (localStorage.setItem("test-permission", said), said);
    PushManager.prototype.getSubscription = async () => (read() ? subscription(read() ?? "") : null) as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      localStorage.setItem(saved, `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`);
      return subscription(read() ?? "") as unknown as PushSubscription;
    };
  }, [answer, subscriptionKey] as const);
}

/** Not read in the page, which is loaded again after signing out. */
export const isListening = async (page: Page) => (await page.context().storageState()).origins.some(({ localStorage: saved }) => saved.some(({ name }) => name === subscriptionKey));
