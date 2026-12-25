// Small spring and gesture maths, described the way Apple does: damping ratio + response (seconds).

export interface SpringState { value: number; velocity: number }

/** Advances a spring towards `target` by `dt` seconds. */
export function springStep(s: SpringState, target: number, dt: number, damping = 1, response = 0.35): SpringState {
  const omega = (2 * Math.PI) / response;
  let { value, velocity } = s;
  // Sub-steps keep the integration stable when a frame is dropped.
  const n = Math.max(1, Math.ceil(dt / 0.004));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    velocity += (-omega * omega * (value - target) - 2 * damping * omega * velocity) * h;
    value += velocity * h;
  }
  return { value, velocity };
}

/** Runs a spring on the display clock. Returns a stop function, so a new touch can grab it mid-flight. */
export function animateSpring({ from, to, velocity = 0, damping = 1, response = 0.35, onUpdate, onRest }: {
  from: number; to: number; velocity?: number; damping?: number; response?: number;
  onUpdate: (value: number) => void; onRest?: () => void;
}): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onUpdate(to);
    onRest?.();
    return () => undefined;
  }
  let state: SpringState = { value: from, velocity };
  let last = performance.now();
  let frame = requestAnimationFrame(function tick(now) {
    state = springStep(state, to, Math.min(0.064, Math.max(0, now - last) / 1000), damping, response);
    last = now;
    if (Math.abs(state.value - to) < 0.5 && Math.abs(state.velocity) < 10) {
      onUpdate(to);
      onRest?.();
      return;
    }
    onUpdate(state.value);
    frame = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(frame);
}

/** How far a flick would coast from here (px), from its release velocity (px/s). */
export const project = (velocity: number, decelerationRate = 0.998) => ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);

/** Progressive resistance past a boundary: the further you pull, the less it follows. */
export const rubberband = (overshoot: number, dimension: number, constant = 0.55) =>
  (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
