import type { Household } from "../account/household";
import { RetryButton } from "../account/RetryButton";
import { SignOutButton } from "../account/SignOutButton";
import { Page } from "../design/Page";
import { homeTexts } from "./home.texts";
import { recipesUrl } from "../recipes/recipes-url";

export function HomeScreen({ household }: { household: Exclude<Household, { kind: "none" }> }) {
  return (
    <Page title={homeTexts.title} link={<a href={recipesUrl}>{homeTexts.ourRecipes}</a>}>
      <p>{homeTexts.notBuiltYet}</p>
      <output>{household.kind === "found" ? homeTexts.household(household.people) : homeTexts[household.kind]}</output>
      {household.kind === "unreachable" && <RetryButton className="text-button" />}
      <p className="support">{homeTexts.version(import.meta.env.VITE_COMMIT)}</p>
      <SignOutButton />
      <button type="button" className="main-button">
        {homeTexts.findRecipes}
      </button>
    </Page>
  );
}
