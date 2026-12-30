import { type Barcode, readBarcode } from "@veckokassen/domain";
import { barcodeDetector, type Detector, NoReader } from "./barcode-detector";

export type CameraProblem = "denied" | "broken" | "noReader";

interface Watching {
  readonly video: HTMLVideoElement;
  /** Which of the codes in a picture has not been read already. */
  readonly newIn: (codes: readonly string[]) => string | undefined;
  readonly onRead: (barcode: Barcode) => void;
  readonly onProblem: (problem: CameraProblem) => void;
}
interface Watched extends Pick<Watching, "video"> {
  readonly signal: AbortSignal;
}

async function startCamera({ video, signal }: Watched) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
  const stop = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  // Closed while the person was asked about the camera.
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop);
  video.srcObject = stream;
  await video.play();
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 150));
type Reading = Watched & Pick<Watching, "newIn" | "onRead">;

/** By their codes. One that the store has made is only known by its digits. */
async function barcodesIn(video: HTMLVideoElement, detector: Detector) {
  const barcodes = new Map<string, Barcode>();
  for (const { rawValue } of await detector.detect(video)) {
    const barcode = readBarcode(rawValue);
    if (barcode) barcodes.set(barcode.kind === "product" ? barcode.code : rawValue, barcode);
  }
  return barcodes;
}

async function readPicture({ video, signal, newIn, onRead }: Reading, detector: Detector) {
  const barcodes = await barcodesIn(video, detector);
  // Closed while the picture was read.
  if (signal.aborted) return;
  const barcode = barcodes.get(newIn([...barcodes.keys()]) ?? "");
  if (barcode) onRead(barcode);
}

/** Until it is closed. */
async function readBarcodes(reading: Reading) {
  const detector = await barcodeDetector();
  while (!reading.signal.aborted) {
    await readPicture(reading, detector);
    await pause();
  }
}

function problemOf(error: unknown): CameraProblem {
  if (error instanceof NoReader) return "noReader";
  return error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "broken";
}

/** Reads barcodes for as long as it is on. The pictures are only read here and never saved or sent. Returns what turns the camera off. */
export function watchCamera({ video, newIn, onRead, onProblem }: Watching): () => void {
  const watching = new AbortController();
  const { signal } = watching;
  const turnOff = () => watching.abort();
  void startCamera({ video, signal })
    .then(() => readBarcodes({ video, signal, newIn, onRead }))
    .catch((error: unknown) => {
      // Closing it interrupts the video, which is no problem.
      if (signal.aborted) return;
      turnOff();
      onProblem(problemOf(error));
    });
  return turnOff;
}
