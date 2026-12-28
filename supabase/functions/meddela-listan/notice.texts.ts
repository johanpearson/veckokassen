import type { Question } from "./question.ts";
import type { Claimed } from "./tell-household.ts";

const noticeTexts = { someone: "Någon i hushållet", mat: "Mat", title: (from: string, list: string) => `${from} har ändrat ${list}` };

/** Read by apps/web/src/offline/service-worker.ts. The listId is what opens the list. */
export const noticeFor = ({ listId, text }: Question, { from, list }: Claimed) =>
  JSON.stringify({ title: noticeTexts.title(from ?? noticeTexts.someone, list ?? noticeTexts.mat), body: text, listId });
