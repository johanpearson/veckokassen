import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { useHasStorePrices } from "../account/store-prices";
import { Surface } from "../components/Surface";
import { RowContent } from "../design/RowContent";
import { familyUrl } from "../family/family-url";
import { HowItWorksSheet } from "../how-it-works/HowItWorksSheet";
import { goTo } from "../navigation/navigation";
import { planTexts } from "../plan/plan.texts";
import { Plate } from "../plates/Plate";
import { weekToPlan } from "../week/iso-week";
import { rememberWeek } from "../week/last-shown-week";
import { loadPlan, usualWeek, type WeekPlan } from "../week/week-plan";
import { planUrl } from "../week/week-url";
import "./Guide.css";
import { guideTexts } from "./guide.texts";
import type { GuideAnswers } from "./guide-answers";
import { loadAnswers } from "./load-answers";
import type { StepProps } from "./StepFrame";
import { useMove } from "./use-move";

const texts = guideTexts.summary;

const plate = { title: "Ugnslax med potatis", ingredients: [{ name: "laxfilé", grams: 600 }, { name: "potatis", grams: 800 }, { name: "dill", grams: 20 }] };

interface Summary {
  readonly plan: WeekPlan;
  readonly answers: GuideAnswers;
}

async function loadSummary(): Promise<Summary | "unreachable"> {
  const [plan, answers] = await Promise.all([loadPlan(usualWeek), loadAnswers()]);
  return plan === "unreachable" || !answers ? "unreachable" : { plan, answers };
}

/** What was answered, and the two ways on. */
export function SummaryStep({ onMove }: Pick<StepProps, "onMove">) {
  const [summary, setSummary] = useState<Summary | "unreachable">();
  const { problem, move } = useMove(onMove);
  useEffect(() => void loadSummary().then(setSummary), []);
  const leaveTo = async (path: string) => {
    if (await move("left")) goTo({ path });
  };
  const planFirst = () => {
    rememberWeek(weekToPlan(new Date()));
    return leaveTo(planUrl);
  };

  return (
    <div className="page guide guide-summary">
      <header className="top-field">
        <Plate {...plate} />
        <h1>{texts.title}</h1>
        <p>{texts.intro}</p>
      </header>
      <main className="content">
        {summary === undefined && <p>{texts.loading}</p>}
        {summary === "unreachable" && <RetryButton className="text-button" />}
        {typeof summary === "object" && <SummaryRows {...summary} />}
        <div className="guide-buttons">
          {problem && <p role="alert">{problem}</p>}
          <button type="button" className="main-button" onClick={planFirst}>
            {texts.plan}
          </button>
          <button type="button" className="outline-button" onClick={() => leaveTo(familyUrl)}>
            {texts.invite}
          </button>
          <HowItWorksSheet />
        </div>
      </main>
    </div>
  );
}

function SummaryRows({ plan, answers }: Summary) {
  const hasStorePrices = useHasStorePrices();
  const rows = [
    { title: texts.household, text: planTexts.summary(plan) },
    { title: texts.exclusions, text: texts.excluded(answers) },
    { title: texts.recipes, text: texts.recipeCount(answers) },
    hasStorePrices ? { title: texts.stores, text: texts.storeNames(answers) } : { title: texts.prices, text: texts.estimated },
  ];
  return (
    <Surface look="milk" className="rows-card">
      <ul className="rows">
        {rows.map((row) => (
          <li key={row.title} className="link-row">
            <RowContent {...row} isPlain />
          </li>
        ))}
      </ul>
    </Surface>
  );
}
