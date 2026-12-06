const HOT_ONLY_SLUGS = new Set(['espresso', 'magic']);
const ICE_ONLY_CATEGORIES = new Set(['milk-shake-series', 'squash-series']);
const ICE_ONLY_SLUGS = new Set(['citrus-x-limon']);

export function getDrinkTempMode(product) {
  if (!product) return 'both';
  if (HOT_ONLY_SLUGS.has(product.slug)) return 'hot-only';
  if (
    ICE_ONLY_CATEGORIES.has(product.category_slug) ||
    ICE_ONLY_SLUGS.has(product.slug)
  ) {
    return 'ice-only';
  }
  return 'both';
}

export function getDefaultTemperature(product) {
  const mode = getDrinkTempMode(product);
  if (mode === 'hot-only') return 'Hot';
  return 'Iced';
}

export function buildDefaultDrinkOptions(product, temperature) {
  const mode = getDrinkTempMode(product);
  const resolvedTemp =
    mode === 'hot-only'
      ? 'Hot'
      : mode === 'ice-only'
      ? 'Iced'
      : temperature || 'Iced';

  return {
    temperature: resolvedTemp,
    sugar: product.slug === 'espresso' ? 'No Sugar' : 'Normal Sugar',
    itemNote: '',
  };
}
