import { type Barcode, readBarcode } from "@veckokassen/domain";
import { barcodeDetector } from "./barcode-detector";

export type CameraProblem = "denied" | "broken";

interface Watching {
  readonly video: HTMLVideoElement;
  /** Once. Then the camera is off. */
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

/** undefined when it was closed before there was one. */
async function nextBarcode({ video, signal }: Watched): Promise<Barcode | undefined> {
  const detector = await barcodeDetector();
  while (!signal.aborted) {
    const found = await detector?.detect(video);
    const barcode = found?.map(({ rawValue }) => readBarcode(rawValue)).find((each) => each !== undefined);
    if (barcode) return barcode;
    await pause();
  }
  return undefined;
}

const problemOf = (error: unknown): CameraProblem => (error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "broken");

/** Looks for a barcode until there is one. The pictures are only read here and never saved or sent. Returns what turns the camera off. */
export function watchCamera({ video, onRead, onProblem }: Watching): () => void {
  const watching = new AbortController();
  const { signal } = watching;
  const turnOff = () => watching.abort();
  /** Nothing is said after it was closed, which also interrupts the video. */
  const unlessClosed = (work: () => void) => {
    if (signal.aborted) return;
    turnOff();
    work();
  };
  void startCamera({ video, signal })
    .then(() => nextBarcode({ video, signal }))
    .then(
      (barcode) => unlessClosed(() => barcode && onRead(barcode)),
      (error: unknown) => unlessClosed(() => onProblem(problemOf(error))),
    );
  return turnOff;
}
