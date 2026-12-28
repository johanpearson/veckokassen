import { useRef } from "react";
import { RowContent } from "../design/RowContent";
import { Sheet } from "../components/Sheet";
import { profileTexts } from "./profile.texts";

const { title, text } = profileTexts.data;

export function AboutData() {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="link-row" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <RowContent title={title} />
      </button>
      <Sheet ref={sheet} title={title}>
        <p>{text}</p>
      </Sheet>
    </>
  );
}
