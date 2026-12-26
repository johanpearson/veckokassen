import type { PlateRecipe } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { Plate } from "../plates/Plate";

interface HomeTopProps {
  /** Above the title. */
  label: string;
  title: string;
  plate?: PlateRecipe | undefined;
  children?: ReactNode;
}

/** The large field at the top, with a plate that is partly outside it. */
export function HomeTop({ label, title, plate, children }: HomeTopProps) {
  return (
    <header className={plate ? "top-field home-top has-plate" : "top-field home-top"}>
      {plate && <Plate {...plate} />}
      <p>{label}</p>
      <h1>{title}</h1>
      {children}
    </header>
  );
}
