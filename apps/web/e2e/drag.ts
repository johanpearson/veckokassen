import type { Locator, Page } from "@playwright/test";

interface Way {
  /** How far, in pixels. */
  x?: number;
  y?: number;
  /** Where it starts, instead of in the middle. */
  fromX?: number;
  /** Milliseconds between each of the ten moves. As slow as a finger that is not in a hurry. */
  pace?: number;
}

/** A finger that is put down on something, moves and is still down. With real touches, since the browser itself decides if they scroll. */
export async function putFinger(page: Page, target: Locator, { x = 0, y = 0, fromX, pace = 20 }: Way) {
  const box = await target.boundingBox();
  if (!box) throw new Error("There is nothing to put the finger on");
  const start = { x: fromX ?? box.x + box.width / 2, y: box.y + box.height / 2 };
  const session = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number }[]) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [start]);
  // Rests first, so that only the move itself can be quick.
  await page.waitForTimeout(200);
  for (let step = 1; step <= 10; step++) {
    await touch("touchMove", [{ x: start.x + (x * step) / 10, y: start.y + (y * step) / 10 }]);
    await page.waitForTimeout(pace);
  }
  return { lift: () => touch("touchEnd", []) };
}

export async function drag(page: Page, target: Locator, way: Way) {
  const finger = await putFinger(page, target, way);
  await finger.lift();
}
