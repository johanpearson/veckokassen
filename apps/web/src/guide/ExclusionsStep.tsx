import { AllergyAnswer } from "./AllergyAnswer";
import { guideTexts } from "./guide.texts";
import { StepFrame, type StepProps } from "./StepFrame";
import { useAllergyAnswer } from "./use-allergy-answer";

const texts = guideTexts.exclusions;

export function ExclusionsStep(props: StepProps) {
  const answer = useAllergyAnswer();
  return (
    <StepFrame {...props} title={texts.title} intro={texts.intro} next={guideTexts.next} skip={texts.later} problem={answer.isAnswered ? undefined : texts.noAnswer}>
      <AllergyAnswer {...answer} />
    </StepFrame>
  );
}
