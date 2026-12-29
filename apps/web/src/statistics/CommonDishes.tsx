import { Plate } from "../plates/Plate";
import "./CommonDishes.css";
import type { EatenDishes } from "./eaten-dishes";
import { statisticsTexts } from "./statistics.texts";

export const CommonDishes = ({ common }: Pick<EatenDishes, "common">) => (
  <ul className="common-dishes">
    {common.map(({ times, ...dish }) => (
      <li key={dish.title}>
        <Plate {...dish} />
        <strong>{dish.title}</strong>
        <span>{statisticsTexts.times(times)}</span>
      </li>
    ))}
  </ul>
);
