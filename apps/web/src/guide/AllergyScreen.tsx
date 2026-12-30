import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { AllergyAnswer } from "./AllergyAnswer";
import { guideTexts } from "./guide.texts";
import { useAllergyAnswer } from "./use-allergy-answer";

const texts = guideTexts.exclusions;

/** The question from the guide, for a household that answers it later. */
export function AllergyScreen() {
  const answer = useAllergyAnswer();
  return (
    <PlainPage title={texts.title} back={{ href: import.meta.env.BASE_URL, name: texts.home }} tabs={<Tabs shown="home" />}>
      <p>{texts.intro}</p>
      <AllergyAnswer {...answer} />
    </PlainPage>
  );
}
