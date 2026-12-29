import "./Bars.css";

interface Bar {
  readonly name: string;
  readonly value: string;
  /** How much of the row it fills. Without a bar when it is 0. */
  readonly percent: number;
  readonly color: string;
}

/** The texts say the same as the bars and the colors. */
export const Bars = ({ bars }: { bars: readonly Bar[] }) => (
  <ul className="bars">
    {bars.map(({ name, value, percent, color }) => (
      <li key={name}>
        <span>{name}</span> <strong>{value}</strong>
        <i style={{ width: `${percent}%`, background: color }} />
      </li>
    ))}
  </ul>
);
