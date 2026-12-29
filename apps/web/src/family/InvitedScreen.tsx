import { RetryButton } from "../account/RetryButton";
import type { Household } from "../account/household";
import { Surface } from "../components/Surface";
import { Page } from "../design/Page";
import { familyTexts } from "./family.texts";

const texts = familyTexts.invited;

/** For an account that opens an invite. Without a household, NoHouseholdScreen is shown instead. */
export function InvitedScreen({ household }: { household: Exclude<Household, { kind: "none" }> }) {
  if (household.kind !== "found") {
    return (
      <Page title={texts.title}>
        <output>{familyTexts[household.kind]}</output>
        {household.kind === "unreachable" && <RetryButton className="main-button" />}
      </Page>
    );
  }
  return (
    <Page title={texts.hasHousehold}>
      <Surface look="milk" className="form-card">
        <p>{texts.explanation}</p>
      </Surface>
      <a className="main-button" href={import.meta.env.BASE_URL}>
        {texts.toHome}
      </a>
    </Page>
  );
}
