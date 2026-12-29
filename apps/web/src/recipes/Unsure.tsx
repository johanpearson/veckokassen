import { TriangleAlert } from "lucide-react";
import "./Unsure.css";

/** What the person has to decide, since the app never guesses. The icon and the text say it without the color. */
export const Unsure = ({ id, children }: { id: string; children: string }) => (
  <strong id={id} className="unsure">
    <TriangleAlert size={18} aria-hidden="true" />
    {children}
  </strong>
);
