import { useEffect, useState } from "react";
import { RowContent } from "../design/RowContent";
import { householdsUrl } from "../profile/profile-url";
import { askIfRunsApp } from "./households";
import { householdsTexts } from "./households.texts";

/** Nothing for those who do not run the app. */
export function HouseholdsRow() {
  const [runsApp, setRunsApp] = useState(false);
  useEffect(() => void askIfRunsApp().then((answer) => setRunsApp(answer === true)), []);
  return (
    runsApp && (
      <a className="link-row" href={householdsUrl}>
        <RowContent title={householdsTexts.title} text={householdsTexts.onlyYou} />
      </a>
    )
  );
}
