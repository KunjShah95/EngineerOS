/**
 * Motion presets for the public pages. Keep timings here so every section
 * moves with the same hand. Tuned by eye; see the design notes in each use.
 */
export const ease = {
  out: [0.22, 1, 0.36, 1] as [number, number, number, number],
  inOut: [0.65, 0, 0.35, 1] as [number, number, number, number],
};

export const spring = {
  snappy: { type: "spring", stiffness: 400, damping: 30 },
  soft: { type: "spring", stiffness: 120, damping: 18 },
  premium: { type: "spring", stiffness: 100, damping: 15 },
  magnetic: { type: "spring", stiffness: 150, damping: 25, mass: 0.3 },
  layout: { type: "spring", stiffness: 260, damping: 32 },
} as const;
