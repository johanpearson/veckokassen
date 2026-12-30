import { ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { remember } from "../navigation/memory";
import "./AddRecipe.css";
import { LinkForm } from "./LinkForm";
import { recipesTexts } from "./recipes.texts";
import { recipesUrl } from "./recipes-url";
import { useImport } from "./use-import";

const statusTexts = { ...recipesTexts.errors, noLink: recipesTexts.noLink, fetching: recipesTexts.fetching };

/** The two ways to add a recipe. When it is closed, what is being fetched is not waited for. */
export function AddRecipe({ onClose }: { onClose: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const { shared, status, fetchLink } = useImport();
  useEffect(() => sheet.current?.showModal(), []);
  const close = () => {
    // A shared link that could not be fetched yet is kept, see useImport.
    if (status === "fetching") remember({ shared: undefined });
    onClose();
  };
  return (
    <Sheet ref={sheet} title={recipesTexts.add} onClose={close}>
      <LinkForm shared={shared} status={status} texts={statusTexts} fetchLink={fetchLink} />
      <a className="write-own" href={`${recipesUrl}/nytt`}>
        {recipesTexts.writeOwn}
        <ChevronRight size={20} aria-hidden="true" />
      </a>
    </Sheet>
  );
}
