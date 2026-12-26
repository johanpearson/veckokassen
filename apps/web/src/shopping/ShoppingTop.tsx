import { useRef } from "react";
import type { ListStore } from "./list-stores";
import { SumField } from "./SumField";
import { type Sum, SumSheet } from "./SumSheet";
import type { ChoosingStore } from "./use-choosing-store";

export function ShoppingTop({ choosing, ...sum }: Sum & { choosing: ChoosingStore }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const choose = async (store: ListStore) => {
    sheet.current?.close();
    // Or the week would be tied to a store that was only suggested.
    if (store === sum.choice?.store) return;
    // Says which store it is now.
    if (await choosing.choose(store)) heading.current?.focus();
  };
  return (
    <>
      <SumField {...sum} headingRef={heading} isLost={choosing.isLost} onOpen={() => sheet.current?.showModal()} />
      <SumSheet {...sum} ref={sheet} onChoose={(store) => void choose(store)} />
    </>
  );
}
