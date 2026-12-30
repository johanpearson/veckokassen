import { ChevronRight } from "lucide-react";

interface RowContentProps {
  title: string;
  text?: string;
  /** Nothing to press. */
  isPlain?: boolean;
}

/** What is in a row with the class "link-row", most often a link or a button. */
export function RowContent({ title, text, isPlain = false }: RowContentProps) {
  return (
    <>
      <span>
        <strong>{title}</strong>
        {text && <span className="support">{text}</span>}
      </span>
      {!isPlain && <ChevronRight aria-hidden="true" />}
    </>
  );
}
