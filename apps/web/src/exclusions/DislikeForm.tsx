import { WareForm } from "../components/WareForm";
import type { ExclusionChange } from "./exclusions";
import { exclusionsTexts } from "./exclusions.texts";

interface DislikeFormProps {
  dislikes: readonly string[];
  onChange: (change: ExclusionChange) => void;
}

const texts = { ...exclusionsTexts, label: exclusionsTexts.dislikes, hint: exclusionsTexts.dislikesHint };

/** The database has the same limits, see supabase/migrations/20261225140000_exclusions.sql. */
export function DislikeForm({ dislikes, onChange }: DislikeFormProps) {
  const change = (name: string, isExcluded: boolean) => onChange({ ware: { kind: "dislike", name }, isExcluded });
  const add = (name: string) => {
    change(name, true);
    return undefined;
  };
  return <WareForm texts={texts} wares={dislikes} onAdd={add} onRemove={(name) => change(name, false)} />;
}
