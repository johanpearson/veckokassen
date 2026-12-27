import { type RefObject, useState } from "react";
import { forgetHousehold } from "../account/forget-household";
import { signOut } from "../account/supabase";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { deleteAccount } from "./delete-account";
import { leaveHousehold } from "./leave-household";
import { leavingTexts } from "./leaving.texts";
import type { Outcome, Refusal } from "./outcome";

const { questions, statuses } = leavingTexts;

/** What the person says yes to. When alone, the household is deleted too. */
const steps = {
  leave: { run: () => leaveHousehold(false), isLeaving: true },
  leaveAlone: { run: () => leaveHousehold(true), isLeaving: true },
  delete: { run: () => deleteAccount(false), isLeaving: false },
  deleteAlone: { run: () => deleteAccount(true), isLeaving: false },
  deleteWithoutHousehold: { run: () => deleteAccount(false), isLeaving: false },
} satisfies Record<keyof typeof questions, { run: () => Promise<Outcome>; isLeaving: boolean }>;
export type Step = keyof typeof steps;

interface LeavingDialogProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  step: Step;
  /** The household has changed since the question was asked, so nothing was done. */
  onChanged: (refusal: Refusal) => void;
}

const isRefusal = (outcome: string): outcome is Refusal => outcome === "last" || outcome === "owner";

function openWithoutHousehold() {
  forgetHousehold();
  location.replace(import.meta.env.BASE_URL);
}

export function LeavingDialog({ ref, step, onChanged }: LeavingDialogProps) {
  const [status, setStatus] = useState<keyof typeof statuses>();
  const confirm = async () => {
    // The button is not disabled, because it would lose its focus.
    if (status === "busy") return;
    setStatus("busy");
    const { run, isLeaving } = steps[step];
    const outcome = navigator.onLine ? await run() : "offline";
    // Still busy until the app has started again.
    if (outcome === "done") return isLeaving ? openWithoutHousehold() : signOut(forgetHousehold);
    if (!isRefusal(outcome)) return setStatus(outcome);
    setStatus("changed");
    onChanged(outcome);
  };
  // Starts the app again to find out, since the household can be gone.
  const close = () => (status === "unsure" ? location.reload() : setStatus(undefined));
  return <ConfirmDialog ref={ref} texts={questions[step]} status={status && statuses[status]} isBusy={status === "busy"} onConfirm={confirm} onClose={close} />;
}
