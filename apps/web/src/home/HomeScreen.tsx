import { useState } from "react";
import type { Household } from "../account/household";
import { RetryButton } from "../account/RetryButton";
import { SignOutButton } from "../account/SignOutButton";
import { Page } from "../design/Page";
import { checkUrl } from "../check/check-url";
import { homeTexts } from "./home.texts";
import { recipesUrl } from "../recipes/recipes-url";
import { weekOf } from "../week/iso-week";
import { weekUrl } from "../week/week-url";

export function HomeScreen({ household }: { household: Exclude<Household, { kind: "none" }> }) {
  const [week] = useState(() => weekOf(new Date()));
  return (
    <Page title={homeTexts.title} link={<a href={recipesUrl}>{homeTexts.ourRecipes}</a>}>
      <p>{homeTexts.notBuiltYet}</p>
      <output>{household.kind === "found" ? homeTexts.household(household.people) : homeTexts[household.kind]}</output>
      {household.kind === "unreachable" && <RetryButton className="text-button" />}
      <a className="source" href={checkUrl}>
        {homeTexts.check}
      </a>
      <p className="support">{homeTexts.version(import.meta.env.VITE_COMMIT)}</p>
      <SignOutButton />
      <a className="main-button" href={weekUrl(week)}>
        {homeTexts.findRecipes}
      </a>
    </Page>
  );
}
