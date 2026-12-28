import type { PlateRecipe } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { Surface } from "../components/Surface";
import { Plate } from "../plates/Plate";
import "./HomeTop.css";

interface HomeTopProps {
  /** Above the title. */
  label: string;
  title: string;
  plate?: PlateRecipe | undefined;
  children?: ReactNode;
}

/** The large card at the top, with a plate that is partly outside it. */
export function HomeTop({ label, title, plate, children }: HomeTopProps) {
  return (
    <header className="top-field home-top">
      <Surface look="milk" className={plate ? "home-card has-plate" : "home-card"}>
        {plate && <Plate {...plate} />}
        <p>{label}</p>
        <h1>{title}</h1>
        {children}
      </Surface>
    </header>
  );
}
