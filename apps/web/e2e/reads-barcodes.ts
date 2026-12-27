import type { Page } from "@playwright/test";

interface Phone {
  formats?: string[];
  /** The name of the browser's error when the camera cannot be used. */
  cameraError?: string;
}

/** The browser in the tests has no camera and cannot read barcodes. This is that part of a phone, with a camera that sees a grey wall. */
export const readsBarcodes = (page: Page, { formats = ["ean_13", "ean_8", "qr_code"], cameraError }: Phone = {}) =>
  page.addInitScript(
    ([supported, error]) => {
      const phone = Object.assign(globalThis, { shownCode: "", cameras: new Array<MediaStream>() });
      class BarcodeDetector {
        static getSupportedFormats = async () => supported;
        detect = async (video: HTMLVideoElement) => (phone.shownCode && video.videoWidth > 0 ? [{ rawValue: phone.shownCode }] : []);
      }
      Object.assign(globalThis, { BarcodeDetector });
      navigator.mediaDevices.getUserMedia = async () => {
        if (error) throw new DOMException("", error);
        const wall = document.createElement("canvas");
        const paint = wall.getContext("2d");
        if (paint) paint.fillStyle = "#665D62";
        paint?.fillRect(0, 0, wall.width, wall.height);
        const camera = wall.captureStream();
        phone.cameras.push(camera);
        return camera;
      };
    },
    [formats, cameraError] as const,
  );
