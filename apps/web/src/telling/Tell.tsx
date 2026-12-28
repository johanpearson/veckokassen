import { useState } from "react";
import { tellTexts } from "./tell.texts";
import { TellSheet } from "./TellSheet";
import { useTelling } from "./use-telling";

interface TellProps {
  /** undefined is Mat. */
  listId: string | undefined;
  /** The button is gone by then. */
  onTold: (text: string) => void;
}

/** Only shown when the person has something to tell somebody. */
export function Tell({ listId, onTold }: TellProps) {
  const { changes, others, canTell, askAgain } = useTelling(listId);
  const [isOpen, setIsOpen] = useState(false);
  const open = () => {
    askAgain();
    setIsOpen(true);
  };
  return (
    <>
      {canTell && (
        <button type="button" className="text-button" aria-haspopup="dialog" onClick={open}>
          {tellTexts.tell}
        </button>
      )}
      {isOpen && <TellSheet listId={listId} changes={changes} others={others} onTold={onTold} onClose={() => setIsOpen(false)} />}
    </>
  );
}
