import { homeTexts } from "./home.texts";

export function HomeScreen() {
  return (
    <main>
      <h1>{homeTexts.title}</h1>
      <p>{homeTexts.version(import.meta.env.VITE_COMMIT)}</p>
    </main>
  );
}
