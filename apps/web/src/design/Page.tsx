import type { ReactNode } from "react";
import { pageTexts } from "./page.texts";

interface PageProps {
  title: string;
  intro?: ReactNode;
  link?: ReactNode;
  /** For the screens that have them at the bottom. */
  tabs?: ReactNode;
  children: ReactNode;
}

/** The frame of a screen: the colored field with the title, and the content below. */
export function Page({ title, intro, link, tabs, children }: PageProps) {
  return (
    <div className="page">
      <header className="top-field">
        <div className="top-bar">
          <span>{pageTexts.appName}</span>
          {link}
        </div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      <main className="content">{children}</main>
      {tabs}
    </div>
  );
}
