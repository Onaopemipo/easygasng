/** Presentation-only rotation; catalogue order, prices and inventory stay authoritative. */
export function randomProductPage(current: number, pages: number, random = Math.random): number {
  if (pages <= 1) return 0;
  const draw = Math.max(0, Math.min(1 - Number.EPSILON, random()));
  const candidate = Math.floor(draw * (pages - 1));
  return candidate >= current ? candidate + 1 : candidate;
}
export function productPageStops(count: number, perPage: number, step: number, maxScroll: number): number[] {
  return Array.from({ length: Math.max(1, Math.ceil(count / perPage)) }, (_, page) =>
    Math.min(page * perPage * step, Math.max(0, maxScroll)),
  );
}
export function productRotationAllowed(state: {
  enabled: boolean; reducedMotion: boolean; focused: boolean; hovered: boolean;
  inView: boolean; documentVisible: boolean; pages: number;
}): boolean {
  return state.enabled && !state.reducedMotion && !state.focused && !state.hovered &&
    state.inView && state.documentVisible && state.pages > 1;
}
export function shuffledProductIndexes(count: number, random = Math.random): number[] {
  const indexes = Array.from({ length: count }, (_, index) => index);
  for (let index = indexes.length - 1; index > 0; index--) {
    const other = Math.floor(Math.max(0, Math.min(1 - Number.EPSILON, random())) * (index + 1));
    [indexes[index], indexes[other]] = [indexes[other], indexes[index]];
  }
  return indexes;
}
