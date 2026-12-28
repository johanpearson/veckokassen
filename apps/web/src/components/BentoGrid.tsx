import type { ReactNode } from "react";
import "./BentoCard.css";

/** Room for two cards beside each other. */
export const BentoGrid = ({ children }: { children: ReactNode }) => <div className="bento-grid">{children}</div>;
