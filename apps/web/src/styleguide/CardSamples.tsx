import { Badge } from "../components/Badge";
import { BentoCard } from "../components/BentoCard";
import { BentoGrid } from "../components/BentoGrid";
import { Carousel } from "../components/Carousel";
import { Price } from "../components/Price";
import { QuestionCard } from "../components/QuestionCard";
import { Surface } from "../components/Surface";
import type { LatestChange } from "../design/latest-change";
import { samples } from "../plates/samples";
import { cardSampleTexts as texts } from "./component-samples.texts";
import { DaySample } from "./DaySample";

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
    <QuestionCard label={texts.yesterday} question={texts.question}>
      <button type="button" className="text-button" onClick={() => onChange({ text: texts.pressed(texts.no) })}>
        {texts.no}
      </button>
      <button type="button" className="text-button" onClick={() => onChange({ text: texts.pressed(texts.yes) })}>
        {texts.yes}
      </button>
    </QuestionCard>
    <Carousel title={texts.week}>
      {texts.days.map((day, index) => (
        <DaySample key={day} day={day} recipe={samples[index]} onChange={onChange} />
      ))}
    </Carousel>
    <Carousel
      title={texts.oneDay}
      action={
        <button type="button" className="text-button" onClick={() => onChange({ text: texts.pressed(texts.change) })}>
          {texts.change}
        </button>
      }
    >
      <DaySample day={texts.days[0]} recipe={samples[0]} onChange={onChange} />
    </Carousel>
  </>
);
