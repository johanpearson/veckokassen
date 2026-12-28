import { CookingPot, House, ListChecks, Users } from "lucide-react";
import { Dock } from "../components/Dock";
import { familyUrl } from "../family/family-url";
import { recipesUrl } from "../recipes/recipes-url";
import { thisWeek } from "../week/iso-week";
import { shoppingUrl } from "../week/week-url";
import { tabsTexts } from "./tabs.texts";

/** The way between the main screens, see navigation.ts. On every screen of a household, with the tab that it belongs to. */
export function Tabs({ shown }: { shown: "home" | "recipes" | "list" | "family" }) {
  const urls = { home: import.meta.env.BASE_URL, recipes: recipesUrl, list: shoppingUrl(thisWeek()), family: familyUrl };
  const tabs = [
    { url: urls.home, text: tabsTexts.home, icon: House },
    { url: urls.recipes, text: tabsTexts.recipes, icon: CookingPot },
    { url: urls.list, text: tabsTexts.list, icon: ListChecks },
    { url: urls.family, text: tabsTexts.family, icon: Users },
  ];
  return <Dock tabs={tabs} shown={urls[shown]} />;
}
