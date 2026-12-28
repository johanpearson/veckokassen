import type { Access } from "../_shared/access.ts";
import type { Subscription } from "../_shared/push.ts";
import { noticeFor } from "./notice.texts.ts";
import { type Question, readQuestion } from "./question.ts";

/** A notice that the database has allowed. */
export interface Claimed {
  readonly id: string;
  /** null for a person without a name. */
  readonly from: string | null;
  /** null for Mat. */
  readonly list: string | null;
}
/** "unknown": the list or the person is not in the household. */
export type Claim = Claimed | { readonly problem: "unknown" | "tooMany" };

export interface HouseholdPhone extends Subscription {
  readonly member_id: string;
}

export interface Surroundings {
  readonly accessOf: (request: Request) => Promise<Access>;
  /** Asked as the caller. */
  readonly claim: (listId: Question["listId"], memberId: Question["memberId"]) => Promise<Claim>;
  readonly phonesFor: (claimId: string) => Promise<readonly HouseholdPhone[]>;
  readonly removePhone: (endpoint: string) => Promise<unknown>;
  /** undefined without our key. */
  readonly send: ((phone: Subscription, text: string) => Promise<"sent" | "gone">) | undefined;
}

const refused = (status: 400 | 401 | 403) => new Response(null, { status });

/** The answers are described in docs/plan/plan.json, interface meddela-listan. Nothing is logged. */
export async function tellHousehold(request: Request, { accessOf, send, ...database }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return refused(access === "signed-out" ? 401 : 403);
  const question = readQuestion(await request.json().catch(() => null));
  if (!question) return refused(400);
  return send ? claimAndSend(question, { ...database, send }) : Response.json({ problem: "noKey" });
}

type Sending = Omit<Surroundings, "accessOf"> & { readonly send: NonNullable<Surroundings["send"]> };

async function claimAndSend(question: Question, { claim, phonesFor, ...sending }: Sending): Promise<Response> {
  const claimed = await claim(question.listId, question.memberId);
  if ("problem" in claimed) return claimed.problem === "unknown" ? refused(403) : Response.json(claimed);
  return Response.json(await tellPhones(await phonesFor(claimed.id), noticeFor(question, claimed), sending));
}

async function tellPhones(phones: readonly HouseholdPhone[], notice: string, { send, removePhone }: Pick<Sending, "send" | "removePhone">) {
  /** Whoever was reached, if anyone. */
  const tell = async ({ member_id, ...phone }: HouseholdPhone) => {
    if ((await send(phone, notice)) === "sent") return [member_id];
    await removePhone(phone.endpoint);
    return [];
  };
  // One that fails does not stop the others.
  const told = await Promise.allSettled(phones.map(tell));
  const reached = new Set(told.flatMap((result) => (result.status === "fulfilled" ? result.value : [])));
  const hasFailed = told.some(({ status }) => status === "rejected");
  return reached.size === 0 && hasFailed ? { problem: "failed" } : { reached: [...reached] };
}
