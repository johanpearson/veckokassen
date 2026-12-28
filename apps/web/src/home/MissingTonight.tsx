import { ChevronRight } from "lucide-react";
import { showMat } from "../shopping/phone-list";
import { shoppingUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import type { HomeDish } from "./home-dishes";
import { missingTonight } from "./missing-tonight";
import "./MissingTonight.css";
import type { HomeWeek } from "./use-home-week";

/** What is left to buy for tonight's dinner, and the way there. */
export const MissingTonight = ({ week: { name, list, dishes = [], left }, dish }: { week: HomeWeek; dish: HomeDish }) => (
  <a className="missing-tonight" href={shoppingUrl(name)} onClick={showMat}>
    {homeTexts.missingTonight(missingTonight({ dishes, tonight: dish, left, isBeforeDishes: list?.isBeforeDishes }))}
    <ChevronRight aria-hidden="true" />
  </a>
);
