import { ChevronRight } from "lucide-react";
import { type FormEvent, useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { remember } from "../navigation/memory";
import "./AddRecipe.css";
import { recipesTexts } from "./recipes.texts";
import { recipesUrl } from "./recipes-url";
import { useImport } from "./use-import";

const statusTexts = { ...recipesTexts.errors, noLink: recipesTexts.noLink, fetching: recipesTexts.fetching };

/** The two ways to add a recipe. When it is closed, what is being fetched is not waited for. */
export function AddRecipe({ onClose }: { onClose: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const { shared, status, fetchLink } = useImport();
  useEffect(() => sheet.current?.showModal(), []);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    fetchLink(String(new FormData(event.currentTarget).get("link")).trim());
  };
  const close = () => {
    // A shared link that could not be fetched yet is kept, see useImport.
    if (status === "fetching") remember({ shared: undefined });
    onClose();
  };
  return (
    <Sheet ref={sheet} title={recipesTexts.add} onClose={close}>
      <form className="link-form" noValidate onSubmit={submit}>
        <label htmlFor="link">{recipesTexts.linkLabel}</label>
        <div>
          <input id="link" name="link" type="url" placeholder="https://" defaultValue={shared} autoComplete="off" aria-describedby="link-status" />
          <button type="submit" disabled={status === "fetching"}>
            {recipesTexts.fetch}
          </button>
        </div>
        <output id="link-status">{status && statusTexts[status]}</output>
      </form>
      <a className="write-own" href={`${recipesUrl}/nytt`}>
        {recipesTexts.writeOwn}
        <ChevronRight size={20} aria-hidden="true" />
      </a>
    </Sheet>
  );
}
