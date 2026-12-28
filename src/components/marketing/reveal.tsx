"use client";

import { motion } from "motion/react";

import { ease } from "@/lib/motion";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in seconds. */
  delay?: number;
  y?: number;
}

/**
 * The one entrance used on the public pages: opacity, a 10px blur and a short
 * rise, once. Reduced motion is handled globally by <MotionConfig>.
 */
export function Reveal({ children, className, delay = 0, y = 10 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, filter: "blur(8px)", y }}
      whileInView={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: ease.out }}
    >
      {children}
    </motion.div>
  );
}
