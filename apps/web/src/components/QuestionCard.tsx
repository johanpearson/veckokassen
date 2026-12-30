import type { ReactNode } from "react";
import "./QuestionCard.css";
import { Surface } from "./Surface";

interface QuestionCardProps {
  /** For a screen reader. */
  label: string;
  question: string;
  /** Text buttons, the one that closes the question first. */
  children: ReactNode;
}

/** Something that the app asks about, and that can be left without an answer. */
export const QuestionCard = ({ label, question, children }: QuestionCardProps) => (
  <section aria-label={label}>
    <Surface look="milk" className="question-card">
      <p>{question}</p>
      {children}
    </Surface>
  </section>
);
