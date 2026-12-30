import type { PlateRecipe } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { pageTexts } from "../design/page.texts";
import { LeftOnHome } from "../guide/LeftOnHome";
import { planTexts } from "../plan/plan.texts";
import { Attribution } from "../stores/Attribution";
import { WatchedOffers } from "../watching/WatchedOffers";
import type { StoreOffers } from "../watching/store-offers";
import { weekToPlan } from "../week/iso-week";
import { rememberWeek } from "../week/last-shown-week";
import { showMat } from "../shopping/phone-list";
import { planUrl, shoppingUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import { HomeTop } from "./HomeTop";
import type { HomeWeek } from "./use-home-week";

const texts = homeTexts.empty;

const plate: PlateRecipe = {
  title: "Kycklinggryta med kokos",
  ingredients: [
    { name: "kycklingfilé", grams: 600 },
    { name: "ris", grams: 300 },
    { name: "kokosmjölk", grams: 400 },
    { name: "röd chili", grams: 15 },
    { name: "koriander", grams: 20 },
  ],
};

interface EmptyWeekProps {
  week: HomeWeek;
  today: Date;
  about: ReactNode;
  /** On what the household watches. */
  offers: readonly StoreOffers[];
}

/** A week without recipes, or one that is not known yet. */
export function EmptyWeek({ week: { name, dishes }, today, about, offers }: EmptyWeekProps) {
  return (
    <>
      {dishes ? <HomeTop label={pageTexts.appName} title={texts.title} plate={plate} /> : <HomeTop label={pageTexts.appName} title={planTexts.week({ name })} />}
      <main className="content home">
        {about}
        {dishes && <p>{texts.explanation}</p>}
        <a className="main-button" href={planUrl} onClick={() => rememberWeek(weekToPlan(today))}>
          {texts.plan}
        </a>
        <a className="outline-button" href={shoppingUrl(name)} onClick={showMat}>
          {texts.list}
        </a>
        <LeftOnHome />
        <WatchedOffers offers={offers} />
        {offers.length > 0 && <Attribution />}
      </main>
    </>
  );
}
