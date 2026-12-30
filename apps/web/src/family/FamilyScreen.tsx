import { useCallback, useEffect, useRef, useState } from "react";
import { signedInAccount } from "../account/supabase";
import { BentoGrid } from "../components/BentoGrid";
import { Surface } from "../components/Surface";
import { Toast } from "../components/Toast";
import type { LatestChange } from "../design/latest-change";
import { Tabs } from "../navigation/Tabs";
import { whenShown } from "../navigation/when-shown";
import { Eaten } from "../statistics/Eaten";
import { ResetStatistics } from "../statistics/ResetStatistics";
import { statisticsTexts } from "../statistics/statistics.texts";
import { WeekCosts } from "../statistics/WeekCosts";
import { type Family, loadFamily } from "./family";
import { familyTexts } from "./family.texts";
import { FamilyLinks } from "./FamilyLinks";
import "./FamilyScreen.css";
import { FamilyStatus } from "./FamilyStatus";
import { FamilyTop } from "./FamilyTop";
import { isOwnedBy } from "./is-owned-by";
import { MemberList } from "./MemberList";
import { RemovalsCheck } from "./RemovalsCheck";
import { RenameHousehold } from "./RenameHousehold";

export function FamilyScreen() {
  const [family, setFamily] = useState<Family>();
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [latest, setLatest] = useState<LatestChange>();
  const [resets, setResets] = useState(0);
  const latestRef = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    const loaded = await loadFamily();
    setIsUnreachable(loaded === "unreachable");
    if (loaded !== "unreachable") setFamily(loaded);
  }, []);
  useEffect(() => whenShown(load), [load]);

  const showChange = (text: string) => {
    setLatest({ text });
    latestRef.current?.focus();
    void load();
  };
  const showReset = () => {
    setResets(resets + 1);
    showChange(statisticsTexts.reset.done);
  };

  return (
    <div className="page">
      <FamilyTop family={family} setInvites={(invites) => family && setFamily({ ...family, invites })} reload={load} />
      <main className="content family">
        <FamilyStatus isLoaded={family !== undefined} isUnreachable={isUnreachable} />
        {/* Counted again after each reset. */}
        <BentoGrid key={resets}>
          <WeekCosts />
          <Eaten />
        </BentoGrid>
        <h2>{familyTexts.settings}</h2>
        <Surface look="milk" className="rows-card">
          <FamilyLinks>
            {family && isOwnedBy(signedInAccount(), family.members) && (
              <>
                <RenameHousehold name={family.name} onDone={showChange} />
                <ResetStatistics onDone={showReset} />
              </>
            )}
          </FamilyLinks>
        </Surface>
        {family && (
          <>
            <h2>{familyTexts.members}</h2>
            <Surface look="milk" className="rows-card">
              <MemberList members={family.members} onChange={showChange} />
            </Surface>
          </>
        )}
        <RemovalsCheck />
        <p className="support">{familyTexts.version}</p>
      </main>
      <div className="week-bottom">
        <Toast ref={latestRef} latest={latest} onClose={() => setLatest(undefined)} />
        <Tabs shown="family" />
      </div>
    </div>
  );
}
