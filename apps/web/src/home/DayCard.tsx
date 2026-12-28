import { EllipsisVertical, Plus } from "lucide-react";
import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import "./DayCard.css";

interface DayCardProps {
  /** "Tor" */
  name: string;
  /** undefined for a day without dinner. */
  dish?: HomeDish;
}

/** What a day's card in the carousel has in it. All of the card is one button. */
export const DayCard = ({ name, dish }: DayCardProps) => (
  <>
    <span className="day-card-name">{name} </span>
    <span className="day-card-plate">{dish && <Plate {...plateOf(dish)} />}</span>
    <span className="day-card-text">
      <strong>{dish?.title ?? homeTexts.noDinner} </strong>
      <span className="support">{dish ? homeTexts.facts(dish) : homeTexts.add}</span>
    </span>
    {dish ? <EllipsisVertical aria-hidden="true" /> : <Plus aria-hidden="true" />}
  </>
);
