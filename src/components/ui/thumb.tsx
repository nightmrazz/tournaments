import { useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * The sliding selection behind a segmented control: drop it into a `relative` container whose
 * selected child has `data-active="true"`. A new selection re-targets it from where it is now.
 */
export function Thumb({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const place = () => {
    const el = ref.current;
    const active = el?.parentElement?.querySelector<HTMLElement>(':scope > [data-active="true"]');
    if (!el || !active) return;
    el.style.width = `${active.offsetWidth}px`;
    el.style.height = `${active.offsetHeight}px`;
    el.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  };
  useLayoutEffect(place);
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const ro = new ResizeObserver(place);
    for (const child of [parent, ...parent.children]) ro.observe(child);
    // Only animate after the first placement, so it doesn't fly in from the corner.
    const frame = requestAnimationFrame(() => ref.current?.setAttribute('data-ready', ''));
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <span ref={ref} aria-hidden className={cn('thumb', className)} />;
}
