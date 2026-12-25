import { useCallback, useRef, type PointerEvent } from 'react';
import { animateSpring, project, rubberband } from './spring';

const HYSTERESIS = 10;

/**
 * Drag a surface away to dismiss it. It tracks the finger 1:1, can be caught mid-flight,
 * and decides from where the flick is heading rather than from where it was released.
 *  - 'down': bottom sheet (pulling up meets resistance)
 *  - 'x':    toast, either side
 */
export function useSwipeDismiss<T extends HTMLElement>(axis: 'down' | 'x', onDismiss: () => void) {
  const ref = useRef<T>(null);
  const offset = useRef(0);
  const stop = useRef<() => void>(() => undefined);
  const drag = useRef<{ start: number; base: number; active: boolean; samples: { p: number; t: number }[] } | null>(null);

  const apply = useCallback((v: number) => {
    offset.current = v;
    const el = ref.current;
    if (el) el.style.translate = v === 0 ? '' : axis === 'down' ? `0 ${v}px` : `${v}px 0`;
  }, [axis]);

  const reset = useCallback(() => { stop.current(); apply(0); }, [apply]);

  const point = (e: PointerEvent) => (axis === 'down' ? e.clientY : e.clientX);

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    stop.current(); // grab it from wherever it currently is
    drag.current = { start: point(e), base: offset.current, active: offset.current !== 0, samples: [{ p: point(e), t: e.timeStamp }] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = point(e);
    if (!d.active) {
      if (Math.abs(p - d.start) < HYSTERESIS) return;
      d.active = true;
      d.start = p;
    }
    d.samples = [...d.samples.filter((s) => e.timeStamp - s.t < 100), { p, t: e.timeStamp }];
    const raw = d.base + p - d.start;
    apply(axis === 'down' && raw < 0 ? rubberband(raw, ref.current?.offsetHeight ?? 400) : raw);
  };

  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    const el = ref.current;
    if (!d?.active || !el) return;
    const first = d.samples[0];
    const velocity = e.timeStamp > first.t ? ((point(e) - first.p) / (e.timeStamp - first.t)) * 1000 : 0;
    const size = axis === 'down' ? el.offsetHeight : el.offsetWidth;
    const landing = offset.current + project(velocity, 0.99);
    const dismiss = axis === 'down' ? landing > size / 2 : Math.abs(landing) > size / 2;
    const to = dismiss ? (axis === 'down' ? size : Math.sign(landing) * (size + 48)) : 0;
    stop.current = animateSpring({
      from: offset.current, to, velocity, damping: dismiss ? 1 : 0.8, response: 0.3,
      onUpdate: apply, onRest: dismiss ? onDismiss : undefined,
    });
  };

  return { ref, reset, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}
