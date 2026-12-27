import { useEffect, useRef, useState } from "react";
import { oneAtATime } from "../account/in-turn";
import { askForProfile, type Profile, type StartTab } from "../account/profile";
import { saveStartTab } from "../account/save-start-tab";
import { keepStartTab } from "../account/start-tab";
import { answerOf } from "../account/supabase";
import type { profileTexts } from "./profile.texts";
import { saveName } from "./save-name";

export type ProfileStatus = keyof typeof profileTexts.statuses | keyof typeof profileTexts.problems;

/** The signed-in person's own profile. A change shows at once, and is taken back if it was not saved. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>();
  const [status, setStatus] = useState<ProfileStatus>();
  /** What the database has. Another change can already be shown when one fails. */
  const saved = useRef<Partial<Profile>>({});
  const [inTurn] = useState(oneAtATime);
  useEffect(
    () =>
      void answerOf(askForProfile()).then((loaded) => {
        if (!loaded) return setStatus("unreachable");
        saved.current = loaded;
        setProfile(loaded);
      }),
    [],
  );

  const show = (part: Partial<Profile>) => setProfile((now) => now && { ...now, ...part });
  /** true when it is saved. */
  const change = async <Field extends keyof Profile>(field: Field, value: Profile[Field], save: () => PromiseLike<{ data: unknown }>) => {
    setStatus(undefined);
    show({ [field]: value });
    // The database answers true when it has changed the person's own row.
    const isSaved = (await inTurn(() => answerOf(save()))) === true;
    if (isSaved) saved.current = { ...saved.current, [field]: value };
    show({ [field]: saved.current[field] });
    setStatus(isSaved ? undefined : "notSaved");
    return isSaved;
  };
  const changeName = async (name: string) => {
    if (await change("name", name, () => saveName(name))) setStatus("nameSaved");
  };
  const changeStartTab = async (startTab: StartTab) => {
    if (await change("startTab", startTab, () => saveStartTab(startTab))) keepStartTab(startTab);
  };
  return { profile, status, changeName, changeStartTab };
}
