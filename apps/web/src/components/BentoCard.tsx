import type { ReactNode } from "react";
import "./BentoCard.css";
import { Surface } from "./Surface";

interface BentoCardProps {
  title: string;
  /** As wide as two others. */
  isWide?: boolean;
  children: ReactNode;
}

/** One thing to know at a glance. */
export const BentoCard = ({ title, isWide = false, children }: BentoCardProps) => (
  <Surface look="milk" className={isWide ? "bento-card bento-card-wide" : "bento-card"}>
    <h3>{title}</h3>
    {children}
  </Surface>
);
