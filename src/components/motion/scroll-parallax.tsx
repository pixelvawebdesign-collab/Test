"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type ScrollParallaxProps = {
  children: ReactNode;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
  strength?: number;
};

export function ScrollParallax({
  children,
  strength = 18,
  ...props
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [strength, -strength]);
  const y = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.45 });

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { y }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
