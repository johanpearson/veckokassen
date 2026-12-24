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
        {Object.entries(samples).map(([recipe, grams]) => {
          const ingredients = Object.entries(grams).map(([name, amount]) => ({ name, grams: amount }));
          return (
            <li key={recipe}>
              <div className="plates-row">
                <Plate title={recipe} ingredients={ingredients} />
                <h2>{recipe}</h2>
              </div>
              <Plate title={recipe} ingredients={ingredients} />
            </li>
          );
        })}
      </ul>
    </main>
  );
}
