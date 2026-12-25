import { useEffect, useState } from "react";
import { answerOf, supabase } from "../account/supabase";
import { whenShown } from "../navigation/when-shown";
import { receptApiTexts } from "../recipes/receptapi.texts";

interface Check {
  /** null: never. */
  readonly checked_at: string | null;
}

const lateAfterMs = 8 * 24 * 60 * 60 * 1000;
const isLate = ({ checked_at }: Check) => checked_at !== null && Date.now() - Date.parse(checked_at) > lateAfterMs;

/** When the job radera-borttagna-recept last succeeded. Nothing when the household has no recipes from ReceptAPI. */
export function RemovalsCheck() {
  const [check, setCheck] = useState<Check>();
  useEffect(
    () =>
      whenShown(async () => {
        const answer = await answerOf<readonly Check[] | null>(supabase.rpc("receptapi_removals_check"));
        if (answer) setCheck(answer[0]);
      }),
    [],
  );
  return (
    check && (
      <p className="support">
        {receptApiTexts.removalsCheck(check.checked_at)} {isLate(check) && receptApiTexts.removalsLate}
      </p>
    )
  );
}
