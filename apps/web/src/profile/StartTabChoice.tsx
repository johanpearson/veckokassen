import { type StartTab, startTabs } from "../account/profile";
import { Segmented } from "../components/Segmented";
import { profileTexts } from "./profile.texts";

const options = startTabs.map((tab) => ({ value: tab, text: profileTexts.startTabs[tab] }));

export function StartTabChoice({ chosen, onChange }: { chosen: StartTab | null; onChange: (tab: StartTab) => void }) {
  return (
    <>
      <h3>{profileTexts.startTab}</h3>
      <Segmented label={profileTexts.startTab} options={options} value={chosen} describedBy="start-tab-hint" onChange={onChange} />
      <p id="start-tab-hint" className="support">
        {profileTexts.startTabHint}
      </p>
    </>
  );
}
