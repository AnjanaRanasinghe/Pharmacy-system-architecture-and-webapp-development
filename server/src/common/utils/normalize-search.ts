// Strips everything but letters/digits before comparing, so a search for
// "co amox" or "coamox" still finds "CO-AMOXICLAV" — punctuation and spacing
// in the stored name shouldn't have to be typed exactly to match it. A plain
// SQL `contains` can't do this cheaply, so callers fetch a candidate set and
// filter with this instead.
export function normalizeForSearch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function matchesSearch(value: string, query: string): boolean {
  return normalizeForSearch(value).includes(normalizeForSearch(query));
}
