/** The browser's reader, which TypeScript does not know, or the app's own. Both work on the phone and without a network. */
export interface Detector {
  detect(video: HTMLVideoElement): Promise<readonly { readonly rawValue: string }[]>;
}
interface DetectorClass {
  new (options: { readonly formats: readonly string[] }): Detector;
  getSupportedFormats(): Promise<readonly string[]>;
}
declare global {
  var BarcodeDetector: DetectorClass | undefined;
}

/** Those that wares have. */
const formats = ["ean_13", "ean_8", "upc_a"] as const;

/** The app's own reader could not be fetched. */
export class NoReader extends Error {}

/** undefined where the browser cannot read the barcodes of wares. Some have the reader but no formats. */
async function browsersReader(): Promise<Detector | undefined> {
  const { BarcodeDetector: Reader } = globalThis;
  const supported = (await Reader?.getSupportedFormats().catch((): readonly string[] => [])) ?? [];
  return Reader && supported.includes("ean_13") ? new Reader({ formats: formats.filter((format) => supported.includes(format)) }) : undefined;
}

const loadOwnReader = async (): Promise<Detector> => (await import("./own-reader")).ownReader({ formats: [...formats] });
let loading: Promise<Detector> | undefined;

/** Kept for as long as the app is open, since it is large. */
async function appsReader(): Promise<Detector> {
  loading ??= loadOwnReader();
  // A bad network in a store can take forever, and then it goes on in the background.
  const tooLong = new Promise<"tooLong">((resolve) => setTimeout(() => resolve("tooLong"), 20_000));
  const loaded = await Promise.race([loading, tooLong]).catch((cause: unknown) => {
    loading = undefined;
    throw new NoReader("The reader was not loaded", { cause });
  });
  if (loaded === "tooLong") throw new NoReader("The reader took too long");
  return loaded;
}

export const barcodeDetector = async (): Promise<Detector> => (await browsersReader()) ?? appsReader();
