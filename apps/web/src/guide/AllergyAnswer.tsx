import { RetryButton } from "../account/RetryButton";
import { Chip } from "../components/Chip";
import { Surface } from "../components/Surface";
import { AllergyPicker } from "../exclusions/AllergyPicker";
import { DislikeForm } from "../exclusions/DislikeForm";
import { exclusionsTexts } from "../exclusions/exclusions.texts";
import "./Guide.css";
import { guideTexts } from "./guide.texts";
import type { useAllergyAnswer } from "./use-allergy-answer";

/** What the household leaves out, where no allergies is an answer too. */
export function AllergyAnswer({ exclusions, problem, change, isNone, answerNone }: ReturnType<typeof useAllergyAnswer>) {
  return (
    <div className="exclusion-answer">
      {exclusions ? (
        <>
          <Surface look="milk" className="form-card">
            <AllergyPicker allergies={exclusions.allergies} onChange={change} />
            {exclusions.allergies.length === 0 && (
              <div className="no-allergies small-chips">
                <Chip isChosen={isNone} onPress={() => answerNone(!isNone)}>
                  {guideTexts.exclusions.none}
                </Chip>
              </div>
            )}
          </Surface>
          <Surface look="milk" className="form-card">
            <DislikeForm dislikes={exclusions.dislikes} onChange={change} />
          </Surface>
        </>
      ) : (
        !problem && <p>{exclusionsTexts.loading}</p>
      )}
      {problem && <p role="alert">{exclusionsTexts.problems[problem]}</p>}
      {problem === "unreachable" && <RetryButton className="text-button" />}
    </div>
  );
}
