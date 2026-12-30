import { useRef } from "react";
import { Sheet } from "../components/Sheet";
import { Surface } from "../components/Surface";
import { Invites } from "../family/Invites";
import type { InviteList } from "../family/use-invites";
import { ApiUsageRows } from "./ApiUsageRows";
import { apiUsageTexts } from "./api-usage.texts";
import { HouseholdRow } from "./HouseholdRow";
import { householdInvites } from "./household-invites";
import type { Households } from "./households";
import { householdsTexts } from "./households.texts";

interface HouseholdListProps extends Omit<InviteList, "kind" | "invites"> {
  loaded: Households;
}

export function HouseholdList({ loaded: { households, invites, usage }, setInvites, reload }: HouseholdListProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <p>{householdsTexts.explanation}</p>
      <Surface look="milk" className="rows-card">
        <ul className="family-list" aria-label={householdsTexts.list}>
          {households.map((household) => (
            <HouseholdRow key={household.id} household={household} reload={reload} />
          ))}
        </ul>
      </Surface>
      <button type="button" className="main-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {householdsTexts.invite}
      </button>
      {usage ? <ApiUsageRows usage={usage} /> : <p role="alert">{apiUsageTexts.unreachable}</p>}
      <Sheet ref={sheet} title={householdsTexts.invite}>
        <Invites kind={householdInvites} invites={invites} setInvites={setInvites} reload={reload} />
      </Sheet>
    </>
  );
}
