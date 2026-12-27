import { storeName } from "@veckokassen/price-sources";
import { keyOf } from "./store";
import type { Link } from "./ware-links";
import { waresTexts } from "./wares.texts";

/** What a ware is called in each store. */
export const LinkList = ({ links }: { links: readonly Link[] }) => (
  <dl>
    {links.map((link) => (
      <div key={keyOf(link.store)}>
        <dt>{storeName(link.store)}</dt>
        <dd>{waresTexts.product(link)}</dd>
        {link.isAutomatic && <dd className="support">{waresTexts.automatic}</dd>}
      </div>
    ))}
  </dl>
);
