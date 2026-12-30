import { useRef } from "react";
import { useHasStorePrices } from "../account/store-prices";
import { Sheet } from "../components/Sheet";
import "./HowItWorks.css";
import { howItWorksTexts } from "./how-it-works.texts";

/** The same texts as the page, for the guide, where the other pages can't be opened. */
export function HowItWorksSheet() {
  const sheet = useRef<HTMLDialogElement>(null);
  const parts = howItWorksTexts.parts(useHasStorePrices());
  return (
    <>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {howItWorksTexts.title}
      </button>
      <Sheet ref={sheet} title={howItWorksTexts.title}>
        <div className="how-it-works">
          {parts.map(({ title, texts }) => (
            <section key={title}>
              <h3>{title}</h3>
              {texts.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </section>
          ))}
        </div>
      </Sheet>
    </>
  );
}
