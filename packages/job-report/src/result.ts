interface Told {
  readonly title: string;
  readonly reason: string;
  readonly more?: string;
}

/** What a job did. The repo is public, so it only has numbers, never a store, a ware or a price. */
export type Result = Told &
  (
    | { readonly state: "done" }
    /** It goes on by itself another day. */
    | { readonly state: "waits" }
    /** action: what Johan does about it. */
    | { readonly state: "failed"; readonly action: string }
  );

const signs = { done: "✅", waits: "⏸️", failed: "❌" };

/** The same line in the list of steps, the log and the summary. */
export function lineOf(result: Result): string {
  const sentences = [`${signs[result.state]} ${result.title}: ${result.reason}`, result.more, nextIn(result)];
  return sentences.flatMap((sentence) => (sentence ? [`${sentence}.`] : [])).join(" ");
}

function nextIn(result: Result): string | undefined {
  if (result.state === "done") return undefined;
  return result.state === "waits" ? "Du behöver inte göra något" : `Gör så här: ${result.action}`;
}
