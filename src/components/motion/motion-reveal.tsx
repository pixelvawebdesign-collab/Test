"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type MotionSectionProps = Omit<ComponentPropsWithoutRef<"section">, "ref"> & {
  children: ReactNode;
  delay?: number;
  reveal?: boolean;
};

type MotionRevealProps = Omit<ComponentPropsWithoutRef<"div">, "ref"> & {
  children: ReactNode;
  delay?: number;
};

const revealTransition = {
  duration: 0.72,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function MotionSection({
  children,
  delay = 0,
  reveal = true,
  ...props
}: MotionSectionProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <motion.section
      initial={reveal && !reducedMotion ? { opacity: 0, y: 22 } : false}
      whileInView={reveal && !reducedMotion ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ ...revealTransition, delay }}
      {...props}
    >
      {children}
    </motion.section>
  );
}

export function MotionReveal({
  children,
  delay = 0,
  ...props
}: MotionRevealProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ ...revealTransition, duration: 0.58, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
