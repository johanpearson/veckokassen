import { useId, useState } from "react";
import { brandsOf } from "./brands-of";
import type { ShownWare } from "./shown-wares";
import { watchedTexts } from "./watched.texts";
import type { Saved, WatchedWare } from "./watched-wares";

/** Saved as soon as it is chosen. */
export function BrandChoice({ ware, onChoose }: { ware: ShownWare; onChoose: (ware: WatchedWare) => Promise<Saved> }) {
  const id = useId();
  /** Shown while it is saved. */
  const [chosen, setChosen] = useState<string>();
  const [isFailed, setIsFailed] = useState(false);
  const choose = async (brand: string) => {
    setChosen(brand);
    const saved = await onChoose({ ware: ware.ware, onlyBrand: brand || null });
    setChosen(undefined);
    setIsFailed(saved !== "saved");
  };
  return (
    <div className="form">
      <label htmlFor={id}>{watchedTexts.chooseBrand}</label>
      <select id={id} value={chosen ?? ware.onlyBrand ?? ""} onChange={({ target }) => void choose(target.value)}>
        <option value="">{watchedTexts.brand({ onlyBrand: null })}</option>
        {brandsOf(ware).map((brand) => (
          <option key={brand} value={brand}>
            {watchedTexts.brand({ onlyBrand: brand })}
          </option>
        ))}
      </select>
      {isFailed && <p role="alert">{watchedTexts.problems.failed}</p>}
    </div>
  );
}
