import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
import "./Carousel.css";
import { carouselTexts } from "./carousel.texts";

interface CarouselProps {
  title: string;
  /** An li for each card, with something to press, or the row cannot be reached with a keyboard. */
  children: ReactNode;
}

/** Cards beside each other. The browser scrolls them and stops at each one. */
export function Carousel({ title, children }: CarouselProps) {
  const id = useId();
  const row = useRef<HTMLUListElement>(null);
  /** As far as from one card to the next. */
  const go = (cards: 1 | -1) => {
    const [first, second] = row.current?.children ?? [];
    if (!first || !second) return;
    row.current?.scrollBy({ left: cards * (second.getBoundingClientRect().x - first.getBoundingClientRect().x) });
  };
  return (
    <section className="carousel" aria-labelledby={id}>
      <div className="carousel-top">
        <h3 id={id}>{title}</h3>
        <button type="button" aria-label={carouselTexts.previous} onClick={() => go(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" aria-label={carouselTexts.next} onClick={() => go(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <ul ref={row} className="carousel-row" aria-labelledby={id}>
        {children}
      </ul>
    </section>
  );
}
