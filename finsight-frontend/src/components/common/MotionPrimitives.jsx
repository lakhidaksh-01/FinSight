import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * AnimatedNumber
 * Smoothly counts up to `value` and formats via `formatter`.
 * Respects `prefers-reduced-motion` by rendering immediately.
 */
export function AnimatedNumber({
  value = 0,
  formatter = (v) => String(Math.round(v)),
  duration = 0.7,
  className = "",
}) {
  const shouldReduceMotion = useReducedMotion();
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const motionVal = useMotionValue(shouldReduceMotion ? numericTarget : 0);
  const [display, setDisplay] = useState(() =>
    formatter(shouldReduceMotion ? numericTarget : 0),
  );

  useEffect(() => {
    if (shouldReduceMotion) {
      motionVal.set(numericTarget);
      setDisplay(formatter(numericTarget));
      return undefined;
    }

    const controls = animate(motionVal, numericTarget, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(formatter(latest));
      },
    });

    return () => controls.stop();
  }, [numericTarget, duration, shouldReduceMotion, motionVal, formatter]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.02,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.34,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export function StaggerContainer({ children, className = "" }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}
