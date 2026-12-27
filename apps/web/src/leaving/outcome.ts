/** "last": nobody else is left, so the household would go too. "owner": someone else must be the owner first. Nothing is done after these two. */
export type Refusal = "last" | "owner";
/** "unsure": no answer, so it can still be done. */
export type Outcome = "done" | Refusal | "signedOut" | "unsure";
