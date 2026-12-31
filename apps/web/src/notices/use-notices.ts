import { useEffect, useState } from "react";
import { keepNotices, type Notices, restoreNotices } from "./keep-notices";
import type { NoticeChoices } from "./notice-choices";
import type { noticesTexts } from "./notices.texts";
import { saveChoice } from "./save-choices";

type Problem = keyof typeof noticesTexts.problems;

/** Call it directly from a press, or the phone does not ask the person. "dismissed": the person closed the question without an answer. */
async function askToShow(): Promise<"denied" | "dismissed" | undefined> {
  const answer = await Notification.requestPermission();
  if (answer === "granted") return undefined;
  return answer === "denied" ? answer : "dismissed";
}

type Outcome = Problem | "dismissed" | undefined;
type Show = (restored: Notices | undefined) => void;

async function save(kind: keyof NoticeChoices, isWanted: boolean, show: Show): Promise<Outcome> {
  const refused = isWanted ? await askToShow() : undefined;
  if (refused) return refused;
  if (!(await saveChoice(kind, isWanted))) return "notSaved";
  show(await restoreNotices());
}

async function listenAgain(show: Show): Promise<Outcome> {
  const refused = await askToShow();
  if (refused) return refused;
  const restored = await restoreNotices();
  show(restored);
  return restored?.isListening ? undefined : "failed";
}

export function useNotices() {
  /** undefined until we know. */
  const [notices, setNotices] = useState<Notices>();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  // Without an answer, what we knew is still the best.
  const show: Show = (restored) => setNotices((now) => restored ?? now);
  useEffect(() => keepNotices(show), []);

  const run = async (work: () => Promise<Outcome>) => {
    // The switches are not disabled, because they would lose their focus.
    if (isBusy) return;
    setIsBusy(true);
    setProblem(undefined);
    const outcome = await work();
    if (outcome !== "dismissed") setProblem(outcome);
    setIsBusy(false);
  };
  const change = (kind: keyof NoticeChoices) => notices && void run(() => save(kind, !notices.choices[kind], show));
  const startAgain = () => void run(() => listenAgain(show));
  return { notices, problem, change, startAgain };
}
