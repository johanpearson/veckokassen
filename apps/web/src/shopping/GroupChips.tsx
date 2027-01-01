import type { ShopGroup } from "@veckokassen/domain";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { shoppingTexts } from "./shopping.texts";
import "./GroupChips.css";

function jumpTo(group: ShopGroup) {
  const heading = document.getElementById(`group-${group}`);
  // The focus comes along, for those who cannot see where the list went.
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView();
}

/** Leads to each part of the shop that has something left to buy. With only one there is nowhere else to go. */
export const GroupChips = ({ groups }: { groups: readonly ShopGroup[] }) =>
  groups.length > 1 && (
    <div className="group-chips small-chips">
      <ChipRow label={shoppingTexts.jumpTo}>
        {groups.map((group) => (
          <Chip key={group} onPress={() => jumpTo(group)}>
            {shoppingTexts.chips[group]}
          </Chip>
        ))}
      </ChipRow>
    </div>
  );
