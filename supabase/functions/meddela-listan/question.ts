export interface Question {
  /** null is Mat. */
  readonly listId: string | null;
  /** null is everyone else in the household. */
  readonly memberId: string | null;
  readonly text: string;
}

const isIdOrNull = (value: unknown): value is string | null => value === null || (typeof value === "string" && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value));
/** undefined when it is empty or too long. */
const readText = (text: unknown) => (typeof text === "string" ? /^.{1,300}$/s.exec(text.trim())?.[0] : undefined);

/** undefined when something is missing, so that a question without a memberId never goes to everyone. */
export function readQuestion(body: unknown): Question | undefined {
  const { listId, memberId, text: asked } = Object(body);
  const text = readText(asked);
  if (!text) return undefined;
  return isIdOrNull(listId) && isIdOrNull(memberId) ? { listId, memberId, text } : undefined;
}
