import type { ReactNode } from "react";

interface SubPageProps {
  title: string;
  /** The screen above. */
  above: { readonly url: string; readonly name: string };
  tabs: ReactNode;
  children: ReactNode;
}

/** The frame of a screen below a tab, without the colored field. */
export function SubPage({ title, above, tabs, children }: SubPageProps) {
  return (
    <div className="page">
      <header className="sub-top">
        <a href={above.url}>
          <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {above.name}
        </a>
        <h1>{title}</h1>
      </header>
      <main className="content">{children}</main>
      {tabs}
    </div>
  );
}
