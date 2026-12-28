import { Check, EllipsisVertical } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { BehindRow } from "./BehindRow";
import "./CheckRow.css";
import { checkRowTexts as texts } from "./check-row.texts";
import { useSwipe } from "./use-swipe";

interface CheckRowProps {
  name: string;
  /** Under the name and the price. */
  about?: string;
  /** The price. */
  children?: ReactNode;
  isChecked: boolean;
  onCheck: (isNowChecked: boolean) => void;
  /** Left out for what cannot be at home. A swipe has no button of its own, so the menu must have it too. */
  onHaveIt?: () => void;
  /** Opens the menu. */
  onMore: () => void;
  /** What the menu is about, when the name is not enough. */
  moreLabel?: string;
  /** For the focus. */
  boxRef?: Ref<HTMLInputElement>;
  moreRef?: Ref<HTMLButtonElement>;
}

/** Something to buy. A swipe to the right checks it, and one to the left puts it among what is at home. */
export function CheckRow({ name, about, children, isChecked, onCheck, onHaveIt, onMore, moreLabel = texts.more(name), boxRef, moreRef }: CheckRowProps) {
  const { offset, behind, handlers, onTransitionEnd } = useSwipe({ isChecked, onCheck, onHaveIt });
  return (
    <li className="check-row" {...handlers}>
      {behind && <BehindRow {...behind} />}
      <div className="check-row-front" style={offset === 0 ? undefined : { translate: `${offset}px`, transition: "none" }} onTransitionEnd={onTransitionEnd}>
        <label>
          <span className="check-row-box">
            <input ref={boxRef} type="checkbox" checked={isChecked} onChange={(event) => onCheck(event.target.checked)} />
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </span>
          <span className="check-row-text">
            <span className="check-row-name">{name}</span>
            {children && <> {children}</>}
            {about && <small> {about}</small>}
          </span>
        </label>
        <button ref={moreRef} type="button" aria-label={moreLabel} aria-haspopup="dialog" onClick={onMore}>
          <EllipsisVertical size={20} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
