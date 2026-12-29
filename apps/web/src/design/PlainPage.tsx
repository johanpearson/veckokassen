import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

interface PlainPageProps {
  title: string;
  /** The screen above. */
  back: { readonly href: string; readonly name: string };
  tabs: ReactNode;
  children: ReactNode;
}

/** The frame of a screen further down: the way back and the title. */
export function PlainPage({ title, back, tabs, children }: PlainPageProps) {
  return (
    <div className="page">
      <header className="plain-top">
        <a href={back.href}>
          <ChevronLeft aria-hidden="true" />
          {back.name}
        </a>
        <h1>{title}</h1>
      </header>
      <main className="content">{children}</main>
      {tabs}
    </div>
  );
}
