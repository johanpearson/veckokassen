import type { Member } from "./family";

export const isOwnedBy = (account: string | undefined, members: readonly Member[]) => members.some(({ accountId, isOwner }) => isOwner && accountId === account);
