import styles from "./NovaOrbitFallback.module.css";

export function NovaOrbitFallback() {
  return (
    <div className={styles.fallback} aria-hidden="true">
      <div className={styles.architecture}>
        <span className={styles.bridge} />
        <span className={styles.spine} />
      </div>
    </div>
  );
}
