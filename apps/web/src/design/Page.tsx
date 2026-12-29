import type { ReactNode } from "react";
import { pageTexts } from "./page.texts";

interface PageProps {
  title: string;
  children: ReactNode;
}

/** The frame of a screen: the title, and the content below. */
export function Page({ title, children }: PageProps) {
  return (
    <div className="page">
      <header className="top-field">
        <div className="top-bar">
          <span>{pageTexts.appName}</span>
        </div>
        <h1>{title}</h1>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
