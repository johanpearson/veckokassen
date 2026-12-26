import type { ReactNode } from "react";

interface RowProps {
  /** "Tor" */
  name: string;
  plate?: ReactNode;
  title: string;
  /** Where the row leads. Without it, the row only tells. */
  link?: { readonly url: string; readonly text: string; readonly icon: string };
}

/** A day in the list on Hem. */
export const Row = ({ name, plate, title, link }: RowProps) => (
  <li>
    <a href={link?.url}>
      <span>{name} </span>
      <div>{plate}</div>
      <span>
        <strong>{title} </strong>
        {link && <span className="support">{link.text}</span>}
      </span>
      {link && (
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={link.icon} />
        </svg>
      )}
    </a>
  </li>
);
