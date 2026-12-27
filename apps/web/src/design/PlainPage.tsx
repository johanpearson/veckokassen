import type { ReactNode } from "react";

interface PlainPageProps {
  title: string;
  /** The screen above. */
  back: { readonly href: string; readonly name: string };
  tabs: ReactNode;
  children: ReactNode;
}

/** The frame of a screen further down: the way back and the title, without the colored field of Page. */
export function PlainPage({ title, back, tabs, children }: PlainPageProps) {
  return (
    <div className="page">
      <header className="plain-top">
        <a href={back.href}>
          <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {back.name}
        </a>
        <h1>{title}</h1>
      </header>
      <main className="content">{children}</main>
      {tabs}
    </div>
  );
}
