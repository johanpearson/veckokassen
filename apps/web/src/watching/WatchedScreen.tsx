import { useRef, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Toast } from "../components/Toast";
import type { LatestChange } from "../design/latest-change";
import { PlainPage } from "../design/PlainPage";
import { familyUrl } from "../family/family-url";
import { Tabs } from "../navigation/Tabs";
import { Attribution } from "../stores/Attribution";
import { AboutSearch } from "./AboutSearch";
import { SuggestedWares } from "./SuggestedWares";
import { useWatched } from "./use-watched";
import { WatchedList } from "./WatchedList";
import { watchedTexts } from "./watched.texts";
import { WatchField } from "./WatchField";

/** What the household wants to know the campaigns of. */
export function WatchedScreen() {
  const watching = useWatched();
  const [latest, setLatest] = useState<LatestChange>();
  const latestRef = useRef<HTMLDivElement>(null);
  const { wares, isUnreachable, hasStores } = watching;
  return (
    <PlainPage
      title={watchedTexts.title}
      back={{ href: familyUrl, name: watchedTexts.back }}
      tabs={
        <div className="week-bottom">
          <Toast ref={latestRef} latest={latest} onClose={() => setLatest(undefined)} />
          <Tabs shown="family" />
        </div>
      }
    >
      <p>{watchedTexts.intro}</p>
      {isUnreachable && (
        <>
          <p role="alert">{watchedTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </>
      )}
      {!wares && !isUnreachable && <p>{watchedTexts.loading}</p>}
      {wares && (
        <>
          {wares.length === 0 && <p>{watchedTexts.empty}</p>}
          <WatchedList wares={wares} watching={watching} onLatest={setLatest} />
          <AboutSearch wares={wares} watching={watching} />
          <SuggestedWares watching={watching} latestRef={latestRef} onLatest={setLatest} />
          <WatchField watching={watching} onLatest={setLatest} />
          {hasStores && <Attribution />}
        </>
      )}
    </PlainPage>
  );
}
