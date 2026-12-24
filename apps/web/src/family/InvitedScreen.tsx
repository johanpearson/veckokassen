import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
import type { ShownHousehold } from "../home/HouseholdStatus";
import { familyTexts } from "./family.texts";

const texts = familyTexts.invited;

/** For an account that opens an invite. Without a household, NoHouseholdScreen is shown instead. */
export function InvitedScreen({ household }: { household: ShownHousehold }) {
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
      <p>{texts.explanation}</p>
      <a className="main-button" href={import.meta.env.BASE_URL}>
        {texts.toWeek}
      </a>
    </Page>
  );
}
