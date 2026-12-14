// Seeded random numbers (mulberry32) so behavior is testable.
export function createRng(seed = 1) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + (b - a) * next(),
    // entries: [[value, weight], ...]; weights ≤ 0 are never picked.
    pick(entries) {
      const live = entries.filter(([, w]) => w > 0);
      if (live.length === 0) return undefined;
      const total = live.reduce((sum, [, w]) => sum + w, 0);
      let r = next() * total;
      for (const [v, w] of live) {
        if (r < w) return v;
        r -= w;
      }
      return live[live.length - 1][0];
    },
  };
}
