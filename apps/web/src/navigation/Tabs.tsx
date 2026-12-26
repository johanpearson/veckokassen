import { familyUrl } from "../family/family-url";
import { recipesUrl } from "../recipes/recipes-url";
import { thisWeek } from "../week/iso-week";
import { shoppingUrl } from "../week/week-url";
import { tabsTexts } from "./tabs.texts";

// The filled part of the icon has the class "fill", see docs/design/source/etapp-4.html.
const icons = {
  home: <path className="fill" d="M4 11l8-7 8 7v9H4z" />,
  recipes: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle className="fill" cx="12" cy="12" r="4.5" />
    </>
  ),
  list: <path d="M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 19.5h3M12 6h8M12 13h8M12 19.5h8" />,
  family: (
    <>
      <circle className="fill" cx="8.5" cy="8" r="3.5" />
      <circle className="fill" cx="17" cy="9.5" r="2.5" />
      <path d="M2.5 20c0-4 2.5-6 6-6s6 2 6 6M17 15c3 0 4.5 1.7 4.5 4.5" />
    </>
  ),
};
type Tab = keyof typeof icons;

/** The way between the main screens, see navigation.ts. On every screen of a household, with the tab that it belongs to. */
export function Tabs({ shown }: { shown: Tab }) {
  const tabs: readonly (readonly [Tab, string])[] = [
    ["home", import.meta.env.BASE_URL],
    ["recipes", recipesUrl],
    ["list", shoppingUrl(thisWeek())],
    ["family", familyUrl],
  ];
  return (
    <nav className="tab-bar" aria-label={tabsTexts.label}>
      {tabs.map(([tab, url]) => (
        <a key={tab} href={url} aria-current={tab === shown ? "page" : undefined}>
          <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
            {icons[tab]}
          </svg>
          {tabsTexts[tab]}
        </a>
      ))}
    </nav>
  );
}
