import { type Caller, callDatabase } from "./call-database.ts";

/** Ends the visit to ReceptAPI. After a refusal nobody can start another, and after isUsedUp nobody can today. */
export type Release = (end: { readonly refusedStatus?: number; readonly isUsedUp?: boolean }) => Promise<unknown>;

export const releaseFor = (caller: Caller): Release => ({ refusedStatus, isUsedUp }) =>
  callDatabase(caller, "rpc/release_receptapi", { refused_status: refusedStatus ?? null, is_used_up: isUsedUp ?? false });
