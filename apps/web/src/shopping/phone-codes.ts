import type { CodeChange, KnownCodes } from "./barcodes";
import { phoneList, save } from "./phone-list";

const withCode = (codes: KnownCodes, { code, ware }: CodeChange): KnownCodes => ({ ...codes, [code]: [ware] });

const waitingNow = () => phoneList().waitingCodes ?? [];

export const addWaitingCode = (change: CodeChange) => save({ waitingCodes: [...waitingNow().filter(({ code }) => code !== change.code), change] });

/** The database has answered. The same code can have been changed again while we waited. */
export function settleCode(change: CodeChange, isSaved: boolean) {
  const { codes = {} } = phoneList();
  save({ waitingCodes: waitingNow().filter((other) => JSON.stringify(other) !== JSON.stringify(change)), ...(isSaved && { codes: withCode(codes, change) }) });
}

/** With the changes that wait to be sent. */
export const codesNow = ({ codes = {}, waitingCodes = [] }: ReturnType<typeof phoneList>) => waitingCodes.reduce(withCode, codes);
