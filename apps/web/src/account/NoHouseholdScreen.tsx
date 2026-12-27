import { useState } from "react";
import { Page } from "../design/Page";
import { invitedToStartWith } from "../family/family-url";
import { JoinForm } from "../family/JoinForm";
import { newHouseholdTexts } from "../family/new-household.texts";
import { NewHouseholdForm } from "../family/NewHouseholdForm";
import { accountTexts } from "./account.texts";
import { DeleteAccount } from "../leaving/DeleteAccount";
import { RetryButton } from "./RetryButton";
import { SignOutButton } from "./SignOutButton";

const texts = accountTexts.noHousehold;

export function NoHouseholdScreen({ accountId }: { accountId: string }) {
  /** For a household of their own. */
  const [code, setCode] = useState(invitedToStartWith);
  if (code !== undefined) {
    return (
      <Page title={newHouseholdTexts.title}>
        <p>{newHouseholdTexts.about}</p>
        <NewHouseholdForm code={code} />
        <RetryButton className="text-button" />
        <SignOutButton />
        <DeleteAccount />
      </Page>
    );
  }
  return (
    <Page title={texts.title}>
      <p>{texts.explanation}</p>
      <p>{texts.join}</p>
      <JoinForm onNewHousehold={setCode} />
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
