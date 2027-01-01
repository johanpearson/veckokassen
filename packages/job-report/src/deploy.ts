import { type Outcome, outcomeOf } from "./outcome.ts";
import type { Result } from "./result.ts";
import { again, openRed } from "./words.ts";

interface Part {
  readonly result: string;
}

/** needs in deploy.yml. ci is skipped when the same files already have a green check. */
export interface DeployNeeds {
  readonly tested: Part & { readonly outputs?: { readonly tested?: string } };
  readonly ci: Part;
  readonly build: Part;
  readonly deploy: Part & { readonly outputs?: { readonly url?: string } };
}

/** Whether the app was published, or what stopped it. */
export const deployOutcome = (needs: DeployNeeds): Outcome => outcomeOf(stoppedResult(needs) ?? publishedResult(needs));

const wasTested = ({ tested }: DeployNeeds) => tested.outputs?.tested === "true";

function publishedResult(needs: DeployNeeds): Result {
  const url = needs.deploy.outputs?.url;
  return { state: "done", title: `Appen ${url ? `på ${url} ` : ""}är uppdaterad`, reason: wasTested(needs) ? "testerna var redan gröna på ändringen" : "testerna kördes nu och är gröna" };
}

/** The first part that did not succeed. */
function stoppedResult(needs: DeployNeeds): Result | undefined {
  const parts = [
    ...(wasTested(needs) ? [] : [{ name: "testerna", ...needs.ci, failed: "blev inte gröna", action: openRed }]),
    { name: "bygget", ...needs.build, failed: "gick fel", action: again },
    { name: "publiceringen", ...needs.deploy, failed: "gick fel", action: again },
  ];
  const stop = parts.find(({ result }) => result !== "success");
  if (!stop) return undefined;
  const reason = `${stop.name} ${endings.get(stop.result) ?? stop.failed}`;
  const action = stop.result === "failure" ? stop.action : again;
  // It can have got through before it failed.
  if (stop.name === "publiceringen" && stop.result !== "skipped") return { state: "failed", title: "Det är oklart om appen är uppdaterad", reason, action };
  return { state: "failed", title: "Appen är inte uppdaterad", reason, more: "Appen ligger kvar som den var", action };
}

const endings = new Map([["cancelled", "avbröts"], ["skipped", "hoppades över"]]);
