import { Page } from "../design/Page";
import { accountTexts } from "./account.texts";
import { RetryButton } from "./RetryButton";
import { SignOutButton } from "./SignOutButton";

const texts = accountTexts.noHousehold;

export function NoHouseholdScreen({ accountId }: { accountId: string }) {
  return (
    <Page title={texts.title}>
      <p>{texts.explanation}</p>
      <p>{texts.join}</p>
      <p>{texts.start}</p>
      <p className="account-id" data-testid="account-id">
        {accountId}
      </p>
      <SignOutButton />
      <RetryButton className="main-button" />
    </Page>
  );
}
