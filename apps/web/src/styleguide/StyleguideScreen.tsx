import { useState } from "react";
import { Plate } from "../plates/Plate";
import { samples } from "../plates/samples";
import { Surface } from "../components/Surface";
import { ComponentSamples } from "./ComponentSamples";
import { DockSample } from "./DockSample";
import "./styleguide.css";
import { colorRows, radiusRows, styleguideTexts as texts, typeRows } from "./styleguide.texts";

const plates = samples.map((recipe) => <Plate key={recipe.title} {...recipe} />);

function Spring({ length }: { length: "short" | "long" }) {
  const [isMoved, setIsMoved] = useState(false);
  return (
    <button type="button" className={`spring spring-${length}`} aria-pressed={isMoved} onClick={() => setIsMoved(!isMoved)}>
      {texts.springs[length]}
      <span>{plates[0]}</span>
    </button>
  );
}

/** Test page for the new design. Nothing in the app links to it. */
export function StyleguideScreen() {
  return (
    <main className="new-design styleguide">
      <h1>{texts.title}</h1>
      <p>{texts.intro}</p>

      <h2>{texts.colors}</h2>
      <ul className="colors">
        {colorRows.map(({ look, name, use }) => (
          <li key={look} className={`color-${look}`}>
            <strong>{name}</strong>
            <span>{use}</span>
          </li>
        ))}
      </ul>

      <h2>{texts.type}</h2>
      <ul className="styleguide-card">
        {typeRows.map(({ look, sample, role }) => (
          <li key={look}>
            <span className={`type-${look}`}>{sample}</span>
            <span className="type-support">{role}</span>
          </li>
        ))}
      </ul>

      <h2>{texts.sizes}</h2>
      <ul className="styleguide-card spaces">
        {[4, 8, 12, 16, 24].map((pixels) => (
          <li key={pixels}>{texts.space(pixels)}</li>
        ))}
      </ul>
      <ul className="radii">
        {radiusRows.map(({ look, name }) => (
          <li key={look} className={`radius-${look}`}>
            {name}
          </li>
        ))}
      </ul>

      <h2>{texts.motion}</h2>
      <p>{texts.motionIntro}</p>
      <Spring length="short" />
      <Spring length="long" />

      <ComponentSamples />

      <h2>{texts.glass}</h2>
      <p>{texts.glassIntro}</p>
      <div className="glass-test">
        <div className="glass-plates">{plates}</div>
        <Surface look="glass" className="glass">
          <strong>{texts.glassTitle}</strong>
          <span className="type-support">{texts.glassSupport}</span>
        </Surface>
      </div>
      <DockSample />
    </main>
  );
}
