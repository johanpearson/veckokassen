import { type FormEvent, useId, useState } from "react";
import { storeName } from "@veckokassen/price-sources";
import { keyOf } from "./store";
import { type Link, type WareLinks, withChoice } from "./ware-links";
import { waresTexts } from "./wares.texts";

interface WareFormProps {
  ware: WareLinks;
  isBusy: boolean;
  onSave: (links: readonly Link[]) => void;
  onCancel: () => void;
}

const missing = "missing";
/** What the menu has chosen: the place of the hit, that the store does not have the ware, or nothing yet. */
const valueOf = ({ product, hits }: Link) => (product ? String(hits.findIndex(({ id }) => id === product.id)) : product === null ? missing : "");
const productAt = (value: string, { hits }: Link) => (value === missing ? null : hits[Number(value)]);

/** One menu for each store. */
export function WareForm({ ware, isBusy, onSave, onCancel }: WareFormProps) {
  const [links, setLinks] = useState(ware.links);
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isBusy) onSave(links);
  };
  return (
    <form className="form" aria-label={waresTexts.changeFor(ware)} onSubmit={submit}>
      {links.map((link, index) => (
        <div key={keyOf(link.store)}>
          <label htmlFor={`${id}-${index}`}>{storeName(link.store)}</label>
          <select id={`${id}-${index}`} value={valueOf(link)} onChange={({ target }) => setLinks(withChoice(links, index, productAt(target.value, link)))}>
            {link.product === undefined && <option value="">{waresTexts.notLinked}</option>}
            {link.hits.map((hit, place) => (
              <option key={hit.id} value={place}>
                {waresTexts.hit(hit)}
              </option>
            ))}
            <option value={missing}>{waresTexts.missing}</option>
          </select>
        </div>
      ))}
      <div className="ware-buttons">
        <button type="button" className="text-button" onClick={onCancel}>
          {waresTexts.cancel}
        </button>
        <button type="submit" className="mark">
          {waresTexts.save}
        </button>
      </div>
    </form>
  );
}
