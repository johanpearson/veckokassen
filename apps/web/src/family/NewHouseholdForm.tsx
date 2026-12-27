import { useEffect, useRef } from "react";
import { CodeForm } from "./CodeForm";
import { startHousehold } from "./join";
import { newHouseholdTexts } from "./new-household.texts";
import { openHousehold } from "./open-household";

/** For someone who was invited to have a household of their own. */
export function NewHouseholdForm({ code }: { code: string }) {
  const name = useRef<HTMLInputElement>(null);
  // The code is already there.
  useEffect(() => name.current?.focus(), []);
  const send = async (field: (name: string) => string) => {
    const answer = await startHousehold({ code: field("code"), name: field("household") });
    return answer === "created" ? openHousehold() : answer;
  };
  return (
    <CodeForm code={code} action={newHouseholdTexts.start} send={send}>
      <label htmlFor="household">{newHouseholdTexts.name}</label>
      <input ref={name} id="household" name="household" placeholder={newHouseholdTexts.example} maxLength={40} autoComplete="off" />
    </CodeForm>
  );
}
