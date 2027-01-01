import { EllipsisVertical } from "lucide-react";
import type { Ref } from "react";
import { BehindRow } from "./BehindRow";
import { CheckBox } from "./CheckBox";
import "./CheckRow.css";
import { CheckRowText, type CheckRowTextProps } from "./CheckRowText";
import { checkRowTexts as texts } from "./check-row.texts";
import { useSwipe } from "./use-swipe";

interface CheckRowProps extends CheckRowTextProps {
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
export function CheckRow({ name, quantity, badge, about, children, isChecked, onCheck, onHaveIt, onMore, moreLabel = texts.more([name, quantity].filter(Boolean).join(" ")), boxRef, moreRef }: CheckRowProps) {
  const { offset, behind, handlers, onTransitionEnd } = useSwipe({ isChecked, onCheck, onHaveIt });
  return (
    <li className="check-row" {...handlers}>
      {behind && <BehindRow {...behind} />}
      <div className="check-row-front" style={offset === 0 ? undefined : { translate: `${offset}px`, transition: "none" }} onTransitionEnd={onTransitionEnd}>
        <label>
          <CheckBox boxRef={boxRef} isChecked={isChecked} onCheck={onCheck} />
          <CheckRowText name={name} quantity={quantity} badge={badge} about={about}>
            {children}
          </CheckRowText>
        </label>
        <button ref={moreRef} type="button" aria-label={moreLabel} aria-haspopup="dialog" onClick={onMore}>
          <EllipsisVertical size={20} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
