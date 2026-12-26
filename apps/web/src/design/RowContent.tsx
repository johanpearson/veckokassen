/** What is in a link or a button with the class "link-row". */
export function RowContent({ title, text }: { title: string; text?: string }) {
  return (
    <>
      <span>
        <strong>{title}</strong>
        {text && <span className="support">{text}</span>}
      </span>
      <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </>
  );
}
