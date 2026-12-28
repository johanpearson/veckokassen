import { Plate } from "./Plate";
import { platesTexts } from "./plates.texts";
import { samples } from "./samples";

/** Test page for the plates. Nothing in the app links to it. */
export function PlatesScreen() {
  return (
    <main className="plates-page">
      <h1>{platesTexts.title}</h1>
      <p>{platesTexts.intro}</p>
      <ul>
        {samples.map((recipe) => (
          <li key={recipe.title}>
            <div className="plates-row">
              <Plate {...recipe} />
              <h2>{recipe.title}</h2>
            </div>
            <Plate {...recipe} />
          </li>
        ))}
      </ul>
    </main>
  );
}
