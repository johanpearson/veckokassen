import { useRef, useState } from "react";
import { CheckRow } from "../components/CheckRow";
import { Kronor } from "../components/Kronor";
import { badgeOf } from "../components/price-badges";
import { PriceBadge } from "../components/PriceBadge";
import { Sheet } from "../components/Sheet";
import type { LatestChange } from "../design/latest-change";
import { checkRowSampleTexts as texts, checkRowWares } from "./component-samples.texts";

type Ware = (typeof checkRowWares)[number];

const without = (wares: readonly Ware[], ware: Ware) => wares.filter((other) => other !== ware);

export function CheckRowSamples({ onChange }: { onChange: (latest: LatestChange | undefined) => void }) {
  const [checked, setChecked] = useState<readonly Ware[]>(checkRowWares.filter((ware) => "isChecked" in ware));
  const [toBuy, setToBuy] = useState<readonly Ware[]>(checkRowWares);
  const [shown, setShown] = useState<Ware>(checkRowWares[0]);
  const menu = useRef<HTMLDialogElement>(null);
  const haveIt = (ware: Ware) => {
    const undo = () => {
      setToBuy(toBuy);
      onChange(undefined);
    };
    setToBuy(without(toBuy, ware));
    onChange({ text: texts.atHome(ware.name), undo });
  };
  const openMenu = (ware: Ware) => {
    setShown(ware);
    menu.current?.showModal();
  };
  const haveShown = () => {
    menu.current?.close();
    haveIt(shown);
  };
  return (
    <>
      <p>{texts.intro}</p>
      <ul className="check-row-samples">
        {toBuy.map((ware) => (
          <CheckRow
            key={ware.name}
            name={ware.name}
            quantity={ware.quantity}
            badge={badgeOf(ware) && <PriceBadge kind={ware.kind} />}
            about={"about" in ware ? ware.about : undefined}
            isChecked={checked.includes(ware)}
            onCheck={(isNowChecked) => setChecked(isNowChecked ? [...checked, ware] : without(checked, ware))}
            onHaveIt={"isOwn" in ware ? undefined : () => haveIt(ware)}
            onMore={() => openMenu(ware)}
          >
            <Kronor kind={ware.kind} kronor={ware.kronor} />
          </CheckRow>
        ))}
      </ul>
      <Sheet ref={menu} title={shown.name}>
        {"isOwn" in shown ? (
          <p>{texts.own}</p>
        ) : (
          <button type="button" className="sample-button" onClick={haveShown}>
            {texts.haveIt}
          </button>
        )}
      </Sheet>
    </>
  );
}
