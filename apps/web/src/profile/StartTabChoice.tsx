import { type StartTab, startTabs } from "../account/profile";
import { profileTexts } from "./profile.texts";

export function StartTabChoice({ chosen, onChange }: { chosen: StartTab | null; onChange: (tab: StartTab) => void }) {
  return (
    <>
      <h2 id="start-tab">{profileTexts.startTab}</h2>
      <fieldset className="switch" aria-labelledby="start-tab" aria-describedby="start-tab-hint">
        {startTabs.map((tab) => (
          <button key={tab} type="button" aria-pressed={tab === chosen} onClick={() => onChange(tab)}>
            {profileTexts.startTabs[tab]}
          </button>
        ))}
      </fieldset>
      <p id="start-tab-hint" className="support">
        {profileTexts.startTabHint}
      </p>
    </>
  );
}
