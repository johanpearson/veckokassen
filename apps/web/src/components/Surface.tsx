import type { ReactNode } from "react";
import "./Surface.css";

interface SurfaceProps {
  look: "milk" | "glass";
  className?: string;
  children: ReactNode;
}

/** What something lies on. Glass is only for what floats above the content. */
export const Surface = ({ look, className = "", children }: SurfaceProps) => <div className={`surface-${look} ${className}`}>{children}</div>;
