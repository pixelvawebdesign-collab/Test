"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ProductCategory } from "@/types/product";
import styles from "./CategorySceneSlot.module.css";

const CategoryScene = dynamic(() => import("./CategoryScene"), {
  ssr: false,
  loading: () => <div className={styles.placeholder} aria-hidden="true" />,
});

export function CategorySceneSlot({ category }: { category: ProductCategory }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={styles.slot} aria-hidden="true">
      {visible ? <CategoryScene category={category} /> : <div className={styles.placeholder} />}
    </div>
  );
}
