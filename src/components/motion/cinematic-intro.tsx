"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./cinematic-intro.module.css";

const INTRO_KEY = "nova-cinematic-intro-seen-v1";

export function CinematicIntro() {
  const [visible, setVisible] = useState(false);
  const autoDismissTimeout = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    try {
      if (window.sessionStorage.getItem(INTRO_KEY) === "1") return;
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // The intro remains optional when storage is unavailable.
    }

    const frame = window.requestAnimationFrame(() => setVisible(true));
    autoDismissTimeout.current = window.setTimeout(() => {
      setVisible(false);
      autoDismissTimeout.current = null;
    }, 10000);

    return () => {
      window.cancelAnimationFrame(frame);
      if (autoDismissTimeout.current !== null) {
        window.clearTimeout(autoDismissTimeout.current);
        autoDismissTimeout.current = null;
      }
    };
  }, []);

  const pauseAutoDismiss = () => {
    if (autoDismissTimeout.current === null) return;
    window.clearTimeout(autoDismissTimeout.current);
    autoDismissTimeout.current = null;
  };

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className={styles.overlay}
          role="region"
          aria-label="معرفی NOVA"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.34, ease: "easeOut" }}
        >
          <motion.div
            className={styles.content}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.emblem} aria-hidden="true">
              <span>N</span>
            </div>
            <p className={styles.wordmark}>NOVA</p>
            <p className={styles.tagline}>A MORE SPATIAL WAY TO DISCOVER TECHNOLOGY</p>
          </motion.div>
          <button
            className={styles.skip}
            type="button"
            onPointerEnter={pauseAutoDismiss}
            onFocus={pauseAutoDismiss}
            onClick={() => setVisible(false)}
          >
            رد شدن <span aria-hidden="true">↗</span>
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
