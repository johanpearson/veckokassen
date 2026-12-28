import { CookingPot, House, ListChecks, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Dock } from "../components/Dock";
import { tabsTexts } from "../navigation/tabs.texts";

const home = "#hem";
const tabs = [
  { url: home, text: tabsTexts.home, icon: House },
  { url: "#recept", text: tabsTexts.recipes, icon: CookingPot },
  { url: "#lista", text: tabsTexts.list, icon: ListChecks },
  { url: "#hushall", text: tabsTexts.family, icon: Users },
];

/** As in links.ts, which leaves the page as it is since these links lead to the same path. */
export function DockSample() {
  const [shown, setShown] = useState(home);
  useEffect(() => {
    const show = ({ target }: MouseEvent) => {
      const link = target instanceof Element && target.closest<HTMLAnchorElement>(".dock a");
      if (link) setShown(link.hash);
    };
    document.addEventListener("click", show);
    return () => document.removeEventListener("click", show);
  }, []);
  return <Dock tabs={tabs} shown={shown} />;
}
