import type { Page } from "@playwright/test";
import { salmon } from "./salmon-list";

const left = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const parities = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
const inverted = (bars: string) => bars.replaceAll(/[01]/g, (bar) => (bar === "0" ? "1" : "0"));

/** The barcode of the salmon as on a package, one for each black bar and zero for each white one. */
function salmonBars(): string {
  const [first = 0, ...digits] = [...salmon].map(Number);
  const right = digits.map((digit) => inverted(left[digit] ?? ""));
  const start = digits.slice(0, 6).map((digit, index) => (parities[first]?.[index] === "L" ? left[digit] : [...(right[index] ?? "")].reverse().join("")));
  return `101${start.join("")}01010${right.slice(6).join("")}101`;
}

/** Puts drawSalmon in the page, which keeps drawing the salmon on a canvas. */
export const drawsSalmon = (page: Page) =>
  page.addInitScript((bars) => {
    const drawSalmon = () => {
      const wall = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const paint = wall.getContext("2d");
      const draw = () => {
        if (!paint) return;
        paint.fillStyle = "#fff";
        paint.fillRect(0, 0, 640, 480);
        paint.fillStyle = "#000";
        for (const [index, bar] of [...bars].entries()) if (bar === "1") paint.fillRect(130 + index * 4, 120, 4, 240);
      };
      draw();
      // A camera without new pictures shows nothing.
      setInterval(draw, 100);
      return wall;
    };
    Object.assign(globalThis, { drawSalmon });
  }, salmonBars());

/** A phone whose browser has no reader of its own, as an iPhone, with a camera that sees the salmon. */
export async function seesSalmon(page: Page) {
  await drawsSalmon(page);
  await page.addInitScript(() => {
    Object.assign(globalThis, { BarcodeDetector: undefined });
    navigator.mediaDevices.getUserMedia = async () => (globalThis as unknown as { drawSalmon: () => HTMLCanvasElement }).drawSalmon().captureStream();
  });
}
