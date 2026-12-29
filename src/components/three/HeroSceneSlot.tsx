"use client";

import dynamic from "next/dynamic";
import { NovaOrbitFallback } from "./nova-orbit/NovaOrbitFallback";
import styles from "./HeroSceneSlot.module.css";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <NovaOrbitFallback />,
});

export function HeroSceneSlot() {
  return (
    <div className={styles.slot} aria-hidden="true">
      <HeroScene />
    </div>
  );
}
