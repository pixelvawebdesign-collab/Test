import type { ButtonHTMLAttributes } from "react";
import styles from "./button.module.css";
type ButtonProps=ButtonHTMLAttributes<HTMLButtonElement>&{variant?:"primary"|"secondary"};
export function Button({variant="primary",className="",...props}:ButtonProps){return <button className={`${styles.button} ${styles[variant]} ${className}`.trim()} {...props}/>;}
