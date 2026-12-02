/*
 * LoadingSkeleton
 * ---------------
 * Reusable shimmer placeholder while data is loading.
 */
function LoadingSkeleton({ className = "", count = 1 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`animate-shimmer rounded-2xl border border-[var(--border-subtle)]/60 ${className}`}
        />
      ))}
    </>
  );
}

export default LoadingSkeleton;
