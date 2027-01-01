import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import "./Carousel.css";
import { carouselTexts } from "./carousel.texts";
import { useEnds } from "./use-ends";

interface CarouselProps {
  title: string;
  heading?: "h2" | "h3";
  /** A button beside the title, for all of the cards. */
  action?: ReactNode;
  /** An li for each card, with something to press, or the row cannot be reached with a keyboard. */
  children: ReactNode;
}

/** The browser is content with a part of the card. With a keyboard you have to see where you are. */
function showFocused({ target }: FocusEvent) {
  // Not what is in a sheet that a card opens.
  const isShown = target instanceof Element && target.matches(":focus-visible:not(dialog *)");
  if (isShown) target.closest(".carousel-row > li")?.scrollIntoView({ block: "nearest", inline: "start" });
}

/** Cards beside each other. The browser scrolls them and stops at each one. */
export function Carousel({ title, heading: Heading = "h3", action, children }: CarouselProps) {
  const id = useId();
  const row = useRef<HTMLUListElement>(null);
  const { isAtStart, isAtEnd } = useEnds(row);
  // onFocus on a list is not allowed by the linter.
  useEffect(() => {
    const cards = row.current;
    cards?.addEventListener("focusin", showFocused);
    return () => cards?.removeEventListener("focusin", showFocused);
  }, []);
  /** As far as from one card to the next. */
  const go = (cards: 1 | -1) => {
    const [first, second] = row.current?.children ?? [];
    if (!first || !second) return;
    row.current?.scrollBy({ left: cards * (second.getBoundingClientRect().x - first.getBoundingClientRect().x) });
  };
  return (
    <section className="carousel" aria-labelledby={id}>
      <div className="carousel-top">
        <Heading id={id}>{title}</Heading>
        {action}
        <button type="button" className="carousel-go" aria-label={carouselTexts.previous} aria-disabled={isAtStart} onClick={() => go(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" className="carousel-go" aria-label={carouselTexts.next} aria-disabled={isAtEnd} onClick={() => go(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <ul ref={row} className="carousel-row" aria-labelledby={id}>
        {children}
      </ul>
    </section>
  );
}
