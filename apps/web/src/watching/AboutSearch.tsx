import { storesTexts } from "../stores/stores.texts";
import { storesUrl } from "../stores/stores-url";
import type { ShownWare } from "./shown-wares";
import type { Watching } from "./use-watched";
import { watchedTexts } from "./watched.texts";

/** What is left before the campaigns can be found. */
export function AboutSearch({ wares, watching: { hasStores, searchStatus, search } }: { wares: readonly ShownWare[]; watching: Watching }) {
  if (!hasStores) {
    return (
      <>
        <p>{watchedTexts.noStores}</p>
        <a className="outline-button" href={storesUrl}>
          {watchedTexts.toStores}
        </a>
      </>
    );
  }
  if (searchStatus === "searching") return <output>{watchedTexts.searching}</output>;
  if (wares.every(({ isSearched }) => isSearched)) return null;
  return (
    <div className="search-wares">
      {searchStatus && <p role="alert">{storesTexts.problems[searchStatus]}</p>}
      <button type="button" className="mark" onClick={() => void search()}>
        {watchedTexts.search}
      </button>
    </div>
  );
}
