import type { LatestChange } from "../design/latest-change";
import { toastSampleTexts as texts } from "./component-samples.texts";

interface ToastSamplesProps {
  onChange: (latest: LatestChange) => void;
  onBusy: (latest: LatestChange) => void;
}

export function ToastSamples({ onChange, onBusy }: ToastSamplesProps) {
  const undo = () => onChange({ text: texts.back });
  return (
    <>
      <p>{texts.intro}</p>
      <button type="button" className="sample-button" onClick={() => onChange({ text: texts.removed, undo })}>
        {texts.withUndo}
      </button>
      <button type="button" className="sample-button" onClick={() => onChange({ text: texts.saved })}>
        {texts.withoutUndo}
      </button>
      <button type="button" className="sample-button" onClick={() => onBusy({ text: texts.sending, undo })}>
        {texts.busy}
      </button>
    </>
  );
}
