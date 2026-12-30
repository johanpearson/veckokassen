import { useState } from "react";
import { Segmented } from "../components/Segmented";
import { Surface } from "../components/Surface";
import { useStartAtTop } from "../design/use-start-at-top";
import "../guide/Guide.css";
import { likelyPhone, type Phone } from "./phone";
import "./Welcome.css";
import { welcomeTexts } from "./welcome.texts";

const { homeScreen: texts } = welcomeTexts;
const phones: readonly Phone[] = ["iphone", "android"];

export function HomeScreenStep({ onNext }: { onNext: () => void }) {
  const [phone, setPhone] = useState(likelyPhone);
  useStartAtTop();
  const { steps, why } = texts.phones[phone];
  return (
    <div className="page guide">
      <header className="top-field">
        <h1>{texts.title}</h1>
        <p>{texts.intro}</p>
      </header>
      <main className="content">
        <Segmented label={texts.phone} options={phones.map((value) => ({ value, text: texts.phones[value].name }))} value={phone} onChange={setPhone} />
        <Surface look="milk" className="form-card">
          <ol className="phone-steps">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Surface>
        <p className="support">{why}</p>
        <div className="guide-buttons">
          <button type="button" className="main-button" onClick={onNext}>
            {welcomeTexts.next}
          </button>
        </div>
      </main>
    </div>
  );
}
