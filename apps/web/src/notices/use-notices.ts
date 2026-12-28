import { useEffect, useState } from "react";
import { onNetworkChange } from "../shopping/sync-list";
import type { noticesTexts } from "./notices.texts";
import { changeNotices, noticeChoices, type NoticeChoices, startNotices, stopNotices } from "./phone-notices";

/** Call it directly from a press, see startNotices. */
async function save(next: NoticeChoices, isListening: boolean) {
  if (isListening) return next.offers || next.list ? changeNotices(next) : stopNotices().then(() => "saved" as const);
  return startNotices(next);
}

/** For this phone only. choices is undefined until we know. */
export function useNotices() {
  const [choices, setChoices] = useState<NoticeChoices>();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<keyof typeof noticesTexts.problems>();
  useEffect(() => {
    // What has been changed here meanwhile is newer.
    const load = () => void noticeChoices().then((saved) => setChoices((now) => now ?? saved));
    load();
    return onNetworkChange(load);
  }, []);

  const change = async (kind: keyof NoticeChoices) => {
    // The switches are not disabled, because they would lose their focus.
    if (isBusy || !choices) return;
    setIsBusy(true);
    setProblem(undefined);
    const next = { ...choices, [kind]: !choices[kind] };
    const outcome = await save(next, choices.offers || choices.list);
    if (outcome === "saved") setChoices(next);
    else if (outcome !== "dismissed") setProblem(outcome);
    setIsBusy(false);
  };
  return { choices, problem, change };
}
