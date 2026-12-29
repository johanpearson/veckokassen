import { Surface } from "../components/Surface";
import { storesTexts } from "./stores.texts";
import { useSearch } from "./use-search";
import { waresTexts } from "./wares.texts";

interface SearchWaresProps {
  /** Searches, one for each ware and store. */
  done: number;
  all: number;
  onFound: () => Promise<void>;
}

export function SearchWares({ done, all, onFound }: SearchWaresProps) {
  const { status, search } = useSearch(onFound);
  const isSearching = status === "searching";
  return (
    <Surface look="milk" className="form-card search-wares">
      <p>{waresTexts.progress({ done, all })}</p>
      {done < all && (
        <>
          <p className="support">{waresTexts.aboutLimit}</p>
          <button type="button" className="mark" disabled={isSearching} onClick={search}>
            {done === 0 ? waresTexts.search : waresTexts.goOn}
          </button>
        </>
      )}
      <output>{status && (isSearching ? waresTexts.searching : storesTexts.problems[status])}</output>
    </Surface>
  );
}
