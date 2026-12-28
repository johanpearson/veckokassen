import { useRef, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { NameSheet } from "../design/NameSheet";
import { Sheet } from "../components/Sheet";
import { icons } from "../home/icons";
import { listsTexts } from "./lists.texts";
import type { OwnList } from "./own-list";

interface OwnListTopProps {
  list: OwnList;
  /** How many wares that would go with the list. */
  count: number;
  onRename: (name: string) => void;
  onRemove: () => void;
}

/** The name of a list besides Mat, and what can be done with the list. */
export function OwnListTop({ list, count, onRename, onRemove }: OwnListTopProps) {
  const { name } = list;
  const [isRenaming, setIsRenaming] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const question = useRef<HTMLDialogElement>(null);
  const rename = () => {
    menu.current?.close();
    setIsRenaming(true);
  };
  const remove = () => {
    menu.current?.close();
    if (count > 0) question.current?.showModal();
    else onRemove();
  };
  const confirm = () => {
    question.current?.close();
    onRemove();
  };
  return (
    <header className="plain-top list-top">
      <h1>{name}</h1>
      <button type="button" className="more-button" aria-label={listsTexts.moreFor(list)} aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.more} />
        </svg>
      </button>
      <Sheet ref={menu} title={name}>
        <ul>
          <li>
            <button type="button" onClick={rename}>
              {listsTexts.rename}
            </button>
          </li>
          <li>
            <button type="button" onClick={remove}>
              {listsTexts.remove}
            </button>
          </li>
        </ul>
      </Sheet>
      {isRenaming && <NameSheet texts={listsTexts} title={listsTexts.rename} action={listsTexts.save} name={name} onSave={onRename} onClose={() => setIsRenaming(false)} />}
      <ConfirmDialog ref={question} texts={listsTexts.confirmRemove(list, count)} onConfirm={confirm} />
    </header>
  );
}
