interface RowListProps {
  title: string;
  /** As written in the recipes. */
  rows: readonly string[];
}

export function RowList({ title, rows }: RowListProps) {
  if (rows.length === 0) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul className="rows">
        {rows.map((row, index) => (
          <li key={index}>{row}</li>
        ))}
      </ul>
    </>
  );
}
