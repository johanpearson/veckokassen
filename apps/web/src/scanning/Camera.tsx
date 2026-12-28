import { useEffect, useEffectEvent, useRef } from "react";
import "./Camera.css";
import { watchCamera } from "./watch-camera";

type CameraProps = Pick<Parameters<typeof watchCamera>[0], "newIn" | "onRead" | "onProblem">;

/** On as long as it is shown. */
export function Camera(props: CameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  const newIn = useEffectEvent(props.newIn);
  const onRead = useEffectEvent(props.onRead);
  const onProblem = useEffectEvent(props.onProblem);
  useEffect(() => (video.current ? watchCamera({ video: video.current, newIn: (codes) => newIn(codes), onRead: (barcode) => onRead(barcode), onProblem: (problem) => onProblem(problem) }) : undefined), []);
  return (
    <div className="camera">
      <video ref={video} muted playsInline aria-hidden="true" />
    </div>
  );
}
