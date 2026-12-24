import { useCallback, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
import { whenShown } from "../navigation/when-shown";
import { type Family, loadFamily } from "./family";
import { familyTexts } from "./family.texts";
import { Invites } from "./Invites";
import { MemberList } from "./MemberList";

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
    <Page title={familyTexts.title} link={<a href={import.meta.env.BASE_URL}>{familyTexts.home}</a>}>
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
          <Invites invites={family.invites} setInvites={(invites) => setFamily({ ...family, invites })} reload={load} />
        </>
      ) : (
        !isUnreachable && <p>{familyTexts.loading}</p>
      )}
    </Page>
  );
}
