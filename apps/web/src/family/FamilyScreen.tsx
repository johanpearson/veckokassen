import { useCallback, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
import { RowContent } from "../design/RowContent";
import { Tabs } from "../navigation/Tabs";
import { whenShown } from "../navigation/when-shown";
import { profileTexts } from "../profile/profile.texts";
import { profileUrl } from "../profile/profile-url";
import { storesUrl } from "../stores/stores-url";
import { usualUrl } from "../week/week-url";
import { type Family, loadFamily } from "./family";
import { familyTexts } from "./family.texts";
import { Invites } from "./Invites";
import { MemberList } from "./MemberList";
import { RemovalsCheck } from "./RemovalsCheck";

export function FamilyScreen() {
  const [family, setFamily] = useState<Family>();
  const [isUnreachable, setIsUnreachable] = useState(false);
  const load = useCallback(async () => {
    const loaded = await loadFamily();
    setIsUnreachable(loaded === "unreachable");
    if (loaded !== "unreachable") setFamily(loaded);
  }, []);
  useEffect(() => whenShown(load), [load]);

  return (
    <Page title={familyTexts.title} tabs={<Tabs shown="family" />}>
      {isUnreachable && (
        <>
          <p role="alert">{familyTexts.unreachable}</p>
          {/* Loads the app again, and a code that is shown would be lost. */}
          {!family && <RetryButton className="text-button" />}
        </>
      )}
      {family ? (
        <>
          <h2>{familyTexts.members}</h2>
          <MemberList members={family.members} />
        </>
      ) : (
        !isUnreachable && <p>{familyTexts.loading}</p>
      )}
      <div className="link-rows">
        <a className="link-row" href={usualUrl}>
          <RowContent title={familyTexts.usual} />
        </a>
        <a className="link-row" href={storesUrl}>
          <RowContent title={familyTexts.stores} />
        </a>
        <a className="link-row" href={profileUrl}>
          <RowContent title={profileTexts.title} text={profileTexts.about} />
        </a>
      </div>
      {family && <Invites invites={family.invites} setInvites={(invites) => setFamily({ ...family, invites })} reload={load} />}
      <RemovalsCheck />
      <p className="support">{familyTexts.version}</p>
    </Page>
  );
}
