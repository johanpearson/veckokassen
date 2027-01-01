import type { ReactNode } from "react";

export interface CheckRowTextProps {
  name: string;
  /** How much to buy. It is on the same line as the price. */
  quantity?: string;
  /** Before the text under the name, such as an offer. */
  badge?: ReactNode;
  /** Under the name and the price. */
  about?: string;
  /** The price. */
  children?: ReactNode;
}

/** The name, with the amount and the price after it, or under it when they do not fit. */
export const CheckRowText = ({ name, quantity, badge, about, children }: CheckRowTextProps) => (
  <span className="check-row-text">
    <span className="check-row-name">{name}</span>
    {(quantity || children) && (
      <span className="check-row-amount">
        {quantity && <span className="check-row-quantity"> {quantity}</span>}
        {children && <> {children}</>}
      </span>
    )}
    {(badge || about) && (
      <small>
        {badge && <> {badge}</>} {about}
      </small>
    )}
  </span>
);
