import { homeTexts } from "./home.texts";

export function HomeScreen() {
  return (
    <div className="page">
      <header className="top-field">
        <div className="top-bar">
          <span>{homeTexts.appName}</span>
          <a href={`${import.meta.env.BASE_URL}vara-recept`}>{homeTexts.ourRecipes}</a>
        </div>
        <h1>{homeTexts.title}</h1>
      </header>
      <main className="content">
        <p>{homeTexts.notBuiltYet}</p>
        <p className="support">{homeTexts.version(import.meta.env.VITE_COMMIT)}</p>
        <button type="button" className="main-button">
          {homeTexts.findRecipes}
        </button>
      </main>
    </div>
  );
}
