import { CodeForm } from "./CodeForm";
import { invitedWith } from "./family-url";
import { familyTexts } from "./family.texts";
import { join } from "./join";
import { openHousehold } from "./open-household";

/** onNewHousehold gets the code when it is for a household of their own. */
export function JoinForm({ onNewHousehold }: { onNewHousehold: (code: string) => void }) {
  const send = async (field: (name: string) => string) => {
    const code = field("code");
    const answer = await join(code);
    if (answer === "joined") return openHousehold();
    if (answer === "new_household") return onNewHousehold(code);
    return answer;
  };
  return <CodeForm code={invitedWith()} action={familyTexts.join} send={send} />;
}
