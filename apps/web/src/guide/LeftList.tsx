import { X } from "lucide-react";
import { useId, useState } from "react";
import { Surface } from "../components/Surface";
import { RowContent } from "../design/RowContent";
import { recipesUrl } from "../recipes/recipes-url";
import { storesUrl } from "../stores/stores-url";
import "./Guide.css";
import type { LeftToAnswer } from "./guide-answers";
import { guideTexts } from "./guide.texts";
import { allergyUrl } from "./guide-url";
import { saveGuide } from "./save-guide";

const texts = guideTexts.left;
const urls = { exclusions: allergyUrl, recipes: recipesUrl, stores: storesUrl };

/** A list that can be closed, except for the allergies. */
export function LeftList({ left, onClosed }: { left: readonly LeftToAnswer[]; onClosed: () => void }) {
  const id = useId();
  const [isNotSaved, setIsNotSaved] = useState(false);
  const close = async () => {
    // Somebody else can have closed it already.
    const isClosed = (await saveGuide("closed")) !== "notSaved";
    setIsNotSaved(!isClosed);
    if (!isClosed) return;
    onClosed();
    // The pressed button is gone.
    document.getElementById("root")?.focus({ preventScroll: true });
  };
  return (
    <section aria-labelledby={id}>
      <Surface look="milk" className="rows-card">
        <div className="left-to-answer">
          <h2 id={id}>{texts.title}</h2>
          {left.some((each) => each !== "exclusions") && (
            <button type="button" className="icon-button" aria-label={texts.close} onClick={close}>
              <X size={22} aria-hidden="true" />
            </button>
          )}
        </div>
        {isNotSaved && <p role="alert">{guideTexts.notSaved}</p>}
        {left.map((each) => (
          <a key={each} className="link-row" href={urls[each]}>
            <RowContent {...texts.rows[each]} />
          </a>
        ))}
      </Surface>
    </section>
  );
}
