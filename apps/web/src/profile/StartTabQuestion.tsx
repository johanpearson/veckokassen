import { useState } from "react";
import { type StartTab, startTabs } from "../account/profile";
import { saveStartTab } from "../account/save-start-tab";
import { answerOf } from "../account/supabase";
import { Surface } from "../components/Surface";
import { Page } from "../design/Page";
import { RowContent } from "../design/RowContent";
import { useStartAtTop } from "../design/use-start-at-top";
import { profileTexts } from "./profile.texts";

const { question, problems } = profileTexts;

/** For everyone the first time. */
export function StartTabQuestion({ onAnswer }: { onAnswer: (tab: StartTab) => void }) {
  const [status, setStatus] = useState<"busy" | "notSaved">();
  useStartAtTop();
  const choose = async (tab: StartTab) => {
    if (status === "busy") return;
    setStatus("busy");
    if ((await answerOf(saveStartTab(tab))) === true) onAnswer(tab);
    else setStatus("notSaved");
  };
  return (
    <Page title={question.title}>
      <p>{question.explanation}</p>
      {status === "notSaved" && <p role="alert">{problems.notSaved}</p>}
      <Surface look="milk" className="rows-card">
        {startTabs.map((tab) => (
          <button key={tab} type="button" className="link-row" onClick={() => choose(tab)}>
            <RowContent title={profileTexts.startTabs[tab]} text={question.about[tab]} />
          </button>
        ))}
      </Surface>
    </Page>
  );
}
