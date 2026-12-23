import type { ReactNode } from "react";
import { pageTexts } from "./page.texts";

/** The frame of a screen: the colored field with the title, and the content below. */
export function Page({ title, link, children }: { title: string; link?: ReactNode; children: ReactNode }) {
  return (
    <div className="page">
      <header className="top-field">
        <div className="top-bar">
          <span>{pageTexts.appName}</span>
          {link}
        </div>
        <h1>{title}</h1>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
