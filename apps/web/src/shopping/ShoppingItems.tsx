import { shopGroups, shoppingList } from "@veckokassen/domain";
import { RetryButton } from "../account/RetryButton";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingRow } from "./ShoppingRow";
import type { useChecked } from "./use-checked";

interface ShoppingItemsProps {
  /** The chosen ones. */
  recipes: readonly SavedRecipe[];
  basket: ReturnType<typeof useChecked>;
}

export function ShoppingItems({ recipes, basket: { checked, problem, change } }: ShoppingItemsProps) {
  const list = shoppingList(recipes.flatMap(({ ingredients }) => ingredients.filter((row) => row.status === "clear")));
  const items = list.map((item) => ({ item, isChecked: checked?.get(item.name) === shoppingTexts.quantity(item) }));
  return (
    <>
      <div className="basket">
        <output>{checked && shoppingTexts.inBasket(items)}</output>
        <span className="support">{shoppingTexts.shared}</span>
      </div>
      <div className="shopping">
        {problem && <p role="alert">{shoppingTexts.problems[problem]}</p>}
        {problem === "unreachable" && <RetryButton className="text-button" />}
        {shopGroups
          .map((group) => ({ group, inGroup: items.filter(({ item }) => item.group === group) }))
          .filter(({ inGroup }) => inGroup.length > 0)
          .map(({ group, inGroup }) => (
            <section key={group}>
              <h2>{shoppingTexts.groups[group]}</h2>
              <ul>
                {inGroup.map(({ item, isChecked }) => (
                  <ShoppingRow key={item.name} item={item} isChecked={isChecked} onChange={checked && ((isNowChecked) => void change(item.name, isNowChecked ? shoppingTexts.quantity(item) : undefined))} />
                ))}
              </ul>
            </section>
          ))}
      </div>
    </>
  );
}
