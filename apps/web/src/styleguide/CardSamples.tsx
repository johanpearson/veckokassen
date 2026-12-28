import { Badge } from "../components/Badge";
import { BentoCard } from "../components/BentoCard";
import { BentoGrid } from "../components/BentoGrid";
import { Carousel } from "../components/Carousel";
import { Price } from "../components/Price";
import { Surface } from "../components/Surface";
import type { LatestChange } from "../design/latest-change";
import { Plate } from "../plates/Plate";
import { samples } from "../plates/samples";
import { cardSampleTexts as texts } from "./component-samples.texts";

export const CardSamples = ({ onChange }: { onChange: (latest: LatestChange) => void }) => (
  <>
    <Surface look="milk" className="surface-sample">
      {texts.milk}
    </Surface>
    <BentoGrid>
      <BentoCard title={texts.tonight} isWide>
        <span className="type-section">{texts.dinner}</span>
      </BentoCard>
      <BentoCard title={texts.left}>
        <span className="type-section">{texts.leftCount}</span>
      </BentoCard>
      <BentoCard title={texts.sum}>
        <Price kind="estimated" kronor={texts.sumKronor} />
      </BentoCard>
      <BentoCard title={texts.store}>
        <span className="type-section">{texts.storeName}</span>
      </BentoCard>
      <BentoCard title={texts.sum}>
        <Badge tone="sage">{texts.saved}</Badge>
      </BentoCard>
    </BentoGrid>
    <Carousel title={texts.week}>
      {texts.days.map((day, index) => {
        const recipe = samples[index];
        return (
          recipe && (
            <li key={day}>
              <Surface look="milk" className="day-sample">
                <Plate {...recipe} />
                <span>
                  <strong>{day}</strong>
                  <button type="button" onClick={() => onChange({ text: texts.pressed(day) })}>
                    {recipe.title}
                  </button>
                </span>
              </Surface>
            </li>
          )
        );
      })}
    </Carousel>
  </>
);
