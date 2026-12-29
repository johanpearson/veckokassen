import { type ReactNode, useId } from "react";
import { Surface } from "../components/Surface";
import "./Group.css";

interface GroupProps {
  title: string;
  /** Rows with lines between them, or fields. */
  look: "rows-card" | "form-card";
  children: ReactNode;
}

/** A heading, and what belongs to it on a card. */
export function Group({ title, look, children }: GroupProps) {
  const id = useId();
  return (
    <section className="group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <Surface look="milk" className={look}>
        {children}
      </Surface>
    </section>
  );
}
