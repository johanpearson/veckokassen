import { type SyntheticEvent, useState } from "react";
import { answerOf } from "../account/supabase";
import { Surface } from "../components/Surface";
import { RowContent } from "../design/RowContent";
import { useStartAtTop } from "../design/use-start-at-top";
import "../guide/Guide.css";
import { profileTexts } from "../profile/profile.texts";
import { saveName } from "../profile/save-name";
import "./Welcome.css";
import { welcomeTexts } from "./welcome.texts";

interface SharedStepProps {
  householdName: string;
  onNext: () => void;
  onSkip: () => void;
}

/** What the household shares, and what the others should call the person. */
export function SharedStep({ householdName, onNext, onSkip }: SharedStepProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"busy" | "notSaved">();
  useStartAtTop();
  const goOn = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (status === "busy") return;
    setStatus("busy");
    const isSaved = !name.trim() || (await answerOf(saveName(name.trim()))) === true;
    if (isSaved) onNext();
    else setStatus("notSaved");
  };
  return (
    <div className="page guide">
      <header className="top-field">
        <h1>{welcomeTexts.title(householdName)}</h1>
        <p>{welcomeTexts.intro}</p>
      </header>
      <main className="content">
        <Surface look="milk" className="rows-card">
          <ul className="rows">
            {welcomeTexts.shared.map((row) => (
              <li key={row.title} className="link-row">
                <RowContent {...row} isPlain />
              </li>
            ))}
          </ul>
        </Surface>
        <form className="welcome-form" onSubmit={goOn}>
          <Surface look="milk" className="form-card">
            <div className="form">
              <label htmlFor="name">{welcomeTexts.name}</label>
              <input id="name" value={name} maxLength={40} autoComplete="name" aria-describedby="name-hint" onChange={({ target }) => setName(target.value)} />
              <p id="name-hint" className="support">
                {welcomeTexts.nameHint}
              </p>
            </div>
          </Surface>
          <div className="guide-buttons">
            {status === "notSaved" && <p role="alert">{profileTexts.problems.notSaved}</p>}
            <button type="submit" className="main-button">
              {welcomeTexts.next}
            </button>
            <button type="button" className="text-button" onClick={() => status !== "busy" && onSkip()}>
              {welcomeTexts.skip}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
