"use client";

import { MotionConfig } from "motion/react";

/** Every animation on the public pages honours the OS reduced-motion setting. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
