import { ChevronRight } from "lucide-react";

/** What is in a link or a button with the class "link-row". */
export function RowContent({ title, text }: { title: string; text?: string }) {
  return (
    <>
      <span>
        <strong>{title}</strong>
        {text && <span className="support">{text}</span>}
      </span>
      <ChevronRight aria-hidden="true" />
    </>
  );
}
