import { familyTexts } from "../family/family.texts";
import { familyUrl } from "../family/family-url";
import type { Step } from "./LeavingDialog";
import { leavingTexts } from "./leaving.texts";
import type { Place } from "./use-place";

const steps = { member: { leave: "leave", delete: "delete" }, alone: { leave: "leaveAlone", delete: "deleteAlone" } } as const;

/** What the person can choose, when we know what it would mean. */
export function Ways({ place, onChoose }: { place: Place; onChoose: (step: Step) => void }) {
  if (place === "loading") return <output>{familyTexts.loading}</output>;
  if (place === "unreachable") return <p role="alert">{familyTexts.unreachable}</p>;
  if (place === "owner") {
    return (
      <>
        <p>{leavingTexts.owner}</p>
        <ul>
          <li>
            <a href={familyUrl}>{leavingTexts.chooseOwner}</a>
          </li>
        </ul>
      </>
    );
  }
  return (
    <ul>
      {(["leave", "delete"] as const).map((way) => (
        <li key={way}>
          <button type="button" className="two-lines" onClick={() => onChoose(steps[place][way])}>
            {leavingTexts.ways[way].name} <span className="support">{leavingTexts.ways[way].about}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
