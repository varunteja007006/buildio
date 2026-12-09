import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactElement, ReactNode } from "react";

export function WishItemList({
  children,
  empty,
}: Readonly<{
  children: ReactElement[];
  empty: ReactNode;
}>) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative">
      <ul className="relative flex flex-col gap-2">
        <AnimatePresence initial={false} mode="popLayout">
          {children}
        </AnimatePresence>
      </ul>
      <AnimatePresence initial={false} mode="popLayout">
        {!children.length && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{
              opacity: 1,
              transition: {
                duration: reduceMotion ? 0 : 0.18,
                delay: reduceMotion ? 0 : 0.14,
              },
            }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.14 }}
          >
            {empty}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
