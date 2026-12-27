import { Page } from "../design/Page";
import { JoinForm } from "../family/JoinForm";
import { accountTexts } from "./account.texts";
import { DeleteAccount } from "../leaving/DeleteAccount";
import { RetryButton } from "./RetryButton";
import { SignOutButton } from "./SignOutButton";

const texts = accountTexts.noHousehold;

export function NoHouseholdScreen({ accountId }: { accountId: string }) {
  return (
    <Page title={texts.title}>
      <p>{texts.explanation}</p>
      <p>{texts.join}</p>
      <JoinForm />
      <p>{texts.start}</p>
      <p className="account-id" data-testid="account-id">
        {accountId}
      </p>
      <RetryButton className="text-button" />
      <SignOutButton />
      <DeleteAccount />
    </Page>
  );
}
