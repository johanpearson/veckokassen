import { loadMarks, type Quantities } from "./checked-items";
import { phoneList, withWaiting } from "./phone-list";

/** What the household does not need to buy. With the changes that this phone has not sent yet. */
export async function loadAtHome(week: string): Promise<Quantities | "unreachable"> {
  const waiting = phoneList().waiting.filter((mark) => mark.week === week);
  const marks = await loadMarks(week);
  return marks === "unreachable" ? marks : (withWaiting(marks, waiting).atHome ?? {});
}
