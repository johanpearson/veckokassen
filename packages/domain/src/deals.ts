import { conditionsIn } from "./offer-label.ts";

/** What one product costs in one store. Kronor for one piece, also when it takes several to get the price. */
export interface ProductPrice {
  readonly amount: number | null;
  readonly unit: string | null;
  /** For everybody. During a campaign it can be the campaign's price. */
  readonly price: number | null;
  readonly memberPrice: number | null;
  readonly multiPrice: number | null;
  /** How many multiPrice takes. */
  readonly multiCount: number | null;
  readonly memberMultiPrice: number | null;
  readonly memberMultiCount: number | null;
  /** null when there is no campaign. Can take a card or several pieces, and in a store with mostly offers only offerLabel says so. */
  readonly offerPrice: number | null;
  /** The ordinary price during a campaign. */
  readonly normalPrice: number | null;
  /** The store's own words, such as "2 för 30". */
  readonly offerLabel: string | null;
}

/** What a price asks for. */
export interface Terms {
  /** Only for so many at a time. */
  readonly count: number;
  readonly needsCard: boolean;
}

/** A price that the household can get. */
interface Deal extends Terms {
  /** For one piece. */
  readonly kronor: number;
  /** At most so many. */
  readonly most: number;
  readonly isOffer: boolean;
}

interface Asked {
  readonly kronor: number | null;
  readonly count?: number | null;
  readonly needsCard?: boolean;
}

/** What it costs when nothing special is asked for. */
function ordinaryIn({ price, offerPrice, normalPrice }: ProductPrice): Deal[] {
  const kronor = price === offerPrice ? normalPrice : (price ?? normalPrice);
  return kronor ? [{ kronor, count: 1, needsCard: false, most: Infinity, isOffer: false }] : [];
}

/** The prices that ask for something, or that a campaign gives. */
function askedIn({ price, memberPrice, multiPrice, multiCount, memberMultiPrice, memberMultiCount, offerPrice }: ProductPrice): Asked[] {
  const conditional = [
    // The first one is used when several cost the same, so those without a card come first.
    { kronor: multiPrice, count: multiCount },
    { kronor: memberPrice, needsCard: true },
    { kronor: memberMultiPrice, count: memberMultiCount, needsCard: true },
  ].filter(({ kronor }) => kronor !== null);
  // Otherwise the campaign is one of the others, and those say what it takes.
  const isOpen = conditional.length === 0 || (price === offerPrice && !conditional.some(({ kronor }) => kronor === offerPrice));
  return isOpen ? [...conditional, { kronor: offerPrice }] : conditional;
}

/** The label is about the campaign's price, whichever of the others it is. */
function withLabel({ kronor, count = 1, needsCard = false }: Asked, { offerPrice, offerLabel }: ProductPrice): Required<Asked> & Pick<Deal, "most"> {
  const label = conditionsIn(offerLabel ?? "");
  const isLabelled = kronor === offerPrice;
  // A price for several is not used when nothing says how many.
  const labelCount = isLabelled && label.count > 1 ? label.count : 0;
  const least = Math.max(count ?? 0, labelCount);
  return { kronor, count: least, needsCard: needsCard || (isLabelled && label.needsCard), most: label.most * (label.isMostPurchases ? least : 1) };
}

/** All the prices that the household can get for the product. */
function dealsIn(product: ProductPrice, hasCard: boolean): readonly Deal[] {
  const isOffer = product.offerPrice !== null;
  const ordinary = ordinaryIn(product);
  if (conditionsIn(product.offerLabel ?? "").isUncertain) return ordinary;
  const special = askedIn(product)
    .map((asked) => withLabel(asked, product))
    .filter(({ needsCard }) => hasCard || !needsCard)
    .flatMap(({ kronor, count, ...rest }) => (kronor && count ? [{ kronor, count, ...rest, isOffer }] : []));
  return [...ordinary, ...special];
}

export interface Paid {
  readonly kronor: number;
  /** The campaign's prices that made it cheaper. Empty without a campaign. */
  readonly offers: readonly Terms[];
}

export const cheapest = <T extends Pick<Paid, "kronor">>(all: readonly T[]) => all.reduce<T | undefined>((best, each) => (best && best.kronor <= each.kronor ? best : each), undefined);

/** The lowest price for one piece that a campaign gives. undefined when it is not lower than the ordinary one. */
export function campaignPrice(product: ProductPrice, { hasCard }: { readonly hasCard: boolean }): (Terms & Pick<Paid, "kronor">) | undefined {
  // The ordinary one first, since the first is used when two cost the same.
  const best = cheapest([...ordinaryIn(product), ...dealsIn(product, hasCard).filter(({ isOffer }) => isOffer)]);
  return best?.isOffer ? best : undefined;
}

const offersOf = (deal: Deal): readonly Terms[] => (deal.isOffer ? [deal] : []);

/** Reads the store's own words only once, since the planner asks for very many weeks. */
export function paying(product: ProductPrice, { hasCard }: { readonly hasCard: boolean }) {
  const deals = dealsIn(product, hasCard);
  const single = cheapest(deals.filter(({ count, most }) => count === 1 && most === Infinity));
  /** The lowest price for exactly so many, never for more to get a lower one. undefined when nobody knows what all of them cost. */
  return (packs: number): Paid | undefined =>
    cheapest(
      deals.flatMap((deal) => {
        const { kronor, count, most } = deal;
        const inDeal = Math.floor(Math.min(packs, most) / count) * count;
        const others = packs - inDeal;
        if (others === 0) return [{ kronor: packs * kronor, offers: offersOf(deal) }];
        return single ? [{ kronor: inDeal * kronor + others * single.kronor, offers: [...(inDeal > 0 ? offersOf(deal) : []), ...offersOf(single)] }] : [];
      }),
    );
}
