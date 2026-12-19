"use client";

import dynamic from "next/dynamic";
import styles from "./HeroSceneSlot.module.css";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <div className={styles.loading} aria-hidden="true" />,
});

export function HeroSceneSlot() {
  return (
    <div className={styles.slot} aria-hidden="true">
      <HeroScene />
    </div>
  );
}
