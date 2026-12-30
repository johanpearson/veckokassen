import { BarcodeDetector, type BarcodeDetectorOptions, prepareZXingModule } from "barcode-detector/ponyfill";
import readerUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

/** The service worker answers with what is here. */
const cacheName = "veckokassen-reader";

/** Also the first time, when no service worker has the page yet. Scanning works without it, so it may fail. */
async function saveForOffline() {
  const files = [import.meta.url, new URL(readerUrl, location.href).href];
  const cache = await caches.open(cacheName);
  const saved = await cache.keys();
  if (files.every((file) => saved.some(({ url }) => url === file))) return;
  await cache.addAll(files);
  await Promise.all(saved.filter(({ url }) => !files.includes(url)).map((old) => cache.delete(old)));
}

/** For the browsers without a reader, as those on an iPhone. A megabyte, so it is only loaded when someone scans. Takes nothing from the rest of the app, or its file would get a new name with every version and be gone for those who have the app open. */
export async function ownReader(options: BarcodeDetectorOptions): Promise<BarcodeDetector> {
  // Otherwise it comes from another company's server.
  await prepareZXingModule({ overrides: { locateFile: () => readerUrl }, fireImmediately: true });
  void saveForOffline().catch(() => undefined);
  return new BarcodeDetector(options);
}
