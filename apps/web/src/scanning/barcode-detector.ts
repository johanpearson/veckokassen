/** The browser's own reader, which TypeScript does not know. It works on the phone and without a network. */
interface Detector {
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
const formats = ["ean_13", "ean_8", "upc_a"];

/** undefined where the browser cannot read the barcodes of wares. Some have the reader but no formats. */
export async function barcodeDetector(): Promise<Detector | undefined> {
  const { BarcodeDetector: Reader } = globalThis;
  // Without a secure address there is no camera.
  if (!Reader || !isSecureContext) return undefined;
  const supported = await Reader.getSupportedFormats().catch((): readonly string[] => []);
  return supported.includes("ean_13") ? new Reader({ formats: formats.filter((format) => supported.includes(format)) }) : undefined;
}
