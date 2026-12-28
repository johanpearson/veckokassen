import "./Badge.css";

interface BadgeProps {
  /** Savings, offers and warnings, estimates, and information. */
  tone: "sage" | "terracotta" | "ochre" | "mist";
  children: string;
}

/** The text says what it means, since a color alone does not. */
export const Badge = ({ tone, children }: BadgeProps) => <span className={`badge badge-${tone}`}>{children}</span>;
