import { cn } from "@workspace/ui/lib/utils";

import { CoffeeCardArt } from "@/components/atoms/coffee-card-art";

import styles from "./poker-card.module.css";

export function CardFace({ value }: Readonly<{ value: number }>) {
  return value === 0 ? (
    <span className={styles.coffee}>
      <CoffeeCardArt />
    </span>
  ) : (
    <span aria-hidden="true">
      <span className={styles.corner}>{value}</span>
      <span className={styles.value}>{value}</span>
      <span className={cn(styles.corner, styles.bottom)}>{value}</span>
    </span>
  );
}
