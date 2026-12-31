import { readWareToUseUp, wareToUseUp, writtenToUseUp } from "@veckokassen/domain";
import { Surface } from "../components/Surface";
import { WareForm } from "../components/WareForm";
import type { WeekPlan } from "../week/week-plan";
import { useUpTexts as texts } from "./use-up.texts";

interface UseUpFormProps {
  /** With their amounts, as they are saved. */
  wares: readonly string[];
  onChange: (change: Pick<WeekPlan, "useUp">) => void;
}

/** The database has the same limit, see supabase/migrations/20270125100000_use_up.sql. */
const mostWares = 5;

/** What the household has at home and wants a dish for, only this week. */
export function UseUpForm({ wares, onChange }: UseUpFormProps) {
  const add = (text: string) => {
    const ware = readWareToUseUp(text);
    if (!ware) return texts.unknown(text);
    const written = writtenToUseUp(ware);
    if (wares.includes(written)) return undefined;
    // Another amount of the same ware takes the place of the first one.
    const others = wares.filter((each) => wareToUseUp(each).name !== ware.name);
    if (others.length >= mostWares) return texts.full;
    onChange({ useUp: [...others, written] });
    return undefined;
  };
  return (
    <Surface look="milk" className="form-card use-up">
      <WareForm texts={texts} wares={wares} onAdd={add} onRemove={(written) => onChange({ useUp: wares.filter((ware) => ware !== written) })} />
    </Surface>
  );
}
