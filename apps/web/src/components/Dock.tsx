import type { LucideIcon } from "lucide-react";
import { tabsTexts } from "../navigation/tabs.texts";
import "./Dock.css";
import { Surface } from "./Surface";

interface DockProps {
  tabs: readonly { readonly url: string; readonly text: string; readonly icon: LucideIcon }[];
  /** The url of the tab that is open. */
  shown: string;
}

/** The way between the main screens. Last on the screen, where it takes the room that it covers. */
export function Dock({ tabs, shown }: DockProps) {
  const index = tabs.findIndex(({ url }) => url === shown);
  return (
    <nav className="dock" aria-label={tabsTexts.label}>
      <Surface look="glass" className="dock-glass">
        <div className="dock-tabs">
          {index !== -1 && <span className="dock-mark" style={{ width: `${100 / tabs.length}%`, translate: `${index * 100}%` }} />}
          {tabs.map(({ url, text, icon: Icon }) => (
            <a key={url} href={url} aria-current={url === shown ? "page" : undefined}>
              <Icon size={22} aria-hidden="true" />
              {text}
            </a>
          ))}
        </div>
      </Surface>
    </nav>
  );
}
