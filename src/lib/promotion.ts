export const POLITICS_PAGE_PRICES = [{ price: 1000, days: 7 }, { price: 3000, days: 21 }, { price: 5000, days: 45 }];
export const BANNER_PAGE_PRICES = [{ price: 500, days: 7 }, { price: 750, days: 14 }, { price: 1000, days: 30 }];

interface Promotable { promoted_until?: string | null; promotion_amount?: number | null }

export const isPromoted = (item: Promotable, now = Date.now()) => !!item.promoted_until && new Date(item.promoted_until).getTime() > now;

/** Running promotions first, the highest payer at the top; everything else in the given order. */
export const promotedFirst = <T extends Promotable>(items: T[], rest: (a: T, b: T) => number, now = Date.now()): T[] => {
  const on = items.filter((i) => isPromoted(i, now)).sort((a, b) => Number(b.promotion_amount || 0) - Number(a.promotion_amount || 0) || rest(a, b));
  return [...on, ...items.filter((i) => !isPromoted(i, now)).sort(rest)];
};
