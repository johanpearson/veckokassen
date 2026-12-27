import { type FormEvent, useEffect, useState } from "react";
import type { Refusal } from "./join";

/** A form with the code of an invite. When send returns nothing, something else is shown instead of the form. */
export function useCodeForm(send: (field: (name: string) => string) => Promise<Refusal | void>) {
  const [refusal, setRefusal] = useState<Refusal>();
  const [busy, setBusy] = useState(false);

  // Another invite was opened here. Only the end of the address changed, so the browser keeps the page.
  useEffect(() => {
    const loadAgain = () => location.reload();
    addEventListener("hashchange", loadAgain);
    return () => removeEventListener("hashchange", loadAgain);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setRefusal(undefined);
    const reason = await send((name) => String(fields.get(name)));
    if (!reason) return;
    setRefusal(reason);
    setBusy(false);
  };
  return { refusal, busy, submit };
}
