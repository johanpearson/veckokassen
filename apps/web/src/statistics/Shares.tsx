import type { FoodGroup, FoodShares } from "@veckokassen/domain";
import { statisticsTexts } from "./statistics.texts";

const colorOf = (group: FoodGroup) => `var(--group-${group})`;

/** The numbers say the same as the colors. */
export const Shares = ({ shares }: Pick<FoodShares, "shares">) => (
  <>
    <div className="food-shares" aria-hidden="true">
      {shares.map(({ group, percent }) => (
        <i key={group} style={{ flexGrow: percent, background: colorOf(group) }} />
      ))}
    </div>
    <ul className="food-key">
      {shares.map((share) => (
        <li key={share.group}>
          <i style={{ background: colorOf(share.group) }} />
          {statisticsTexts.share(share)}
        </li>
      ))}
    </ul>
  </>
);
