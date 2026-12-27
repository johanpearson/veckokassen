export interface Surroundings {
  /** "gone" when the account is already deleted. */
  readonly caller: () => Promise<{ readonly id: string } | "signed-out" | "gone">;
  /** Asked as the caller. Only "left" allows the account to go. */
  readonly leaveHousehold: (andDeleteIt: boolean) => Promise<"left" | "owner" | "last">;
  readonly deleteUser: (id: string) => Promise<void>;
}

/** The answers are described in docs/plan/plan.json, interface radera-konto. */
export async function deleteAccount(request: Request, { caller, leaveHousehold, deleteUser }: Surroundings): Promise<Response> {
  const person = await caller();
  if (person === "signed-out") return new Response(null, { status: 401 });
  // The answer to an earlier try can have been lost.
  if (person === "gone") return Response.json({});
  const body: { andHousehold?: unknown } | null = await request.json().catch(() => null);
  const left = await leaveHousehold(body?.andHousehold === true);
  if (left !== "left") return Response.json({ problem: left });
  // If this fails the person has left, and can try again from the screen for those without a household.
  await deleteUser(person.id);
  return Response.json({});
}
