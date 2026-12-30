import { useState } from "react";
import type { StartTab } from "../account/profile";
import { StartTabQuestion } from "../profile/StartTabQuestion";
import { HomeScreenStep } from "./HomeScreenStep";
import { SharedStep } from "./SharedStep";

const isOnHomeScreen = () => matchMedia("(display-mode: standalone)").matches;

interface WelcomeScreenProps {
  householdName: string;
  onDone: (tab: StartTab) => void;
}

/** For the person who has just joined a household. The home screen comes last, when there is nothing left to ask in the app that is opened from there. */
export function WelcomeScreen({ householdName, onDone }: WelcomeScreenProps) {
  const [step, setStep] = useState<"shared" | "startTab">("shared");
  const [isSkipping, setIsSkipping] = useState(isOnHomeScreen);
  const [startTab, setStartTab] = useState<StartTab>();
  const skip = () => {
    setIsSkipping(true);
    setStep("startTab");
  };
  const answer = (tab: StartTab) => {
    if (isSkipping) onDone(tab);
    else setStartTab(tab);
  };
  if (step === "shared") return <SharedStep householdName={householdName} onNext={() => setStep("startTab")} onSkip={skip} />;
  return startTab ? <HomeScreenStep onNext={() => onDone(startTab)} /> : <StartTabQuestion onAnswer={answer} />;
}
