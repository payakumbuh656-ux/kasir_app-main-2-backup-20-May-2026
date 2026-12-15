import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/**
 * Renders a long list in pages: the first `step` items, then more as the
 * sentinel element scrolls into view. Resets when `resetKey` changes
 * (search text, category, sort). Data is untouched; only rendering is limited.
 */
export function useIncrementalList<T>(items: T[], step = 60, resetKey: unknown = undefined) {
  const [limit, setLimit] = useState(step);
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    setLimit(step);
  }, [resetKey, step]);

  const hasMore = items.length > limit;

  const sentinelRef = useCallback(
    (node: HTMLElement | null) => {
      observer.current?.disconnect();
      if (!node || !hasMore) return;
      observer.current = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) setLimit((value) => value + step);
        },
        { rootMargin: "600px" }
      );
      observer.current.observe(node);
    },
    [hasMore, step]
  );

  useEffect(() => () => observer.current?.disconnect(), []);

  const showMore = useCallback(() => setLimit((value) => value + step), [step]);

  const visible = useMemo(() => (hasMore ? items.slice(0, limit) : items), [items, limit, hasMore]);

  return {
    visible,
    hasMore,
    remaining: Math.max(0, items.length - limit),
    showMore,
    sentinelRef,
  };
}
