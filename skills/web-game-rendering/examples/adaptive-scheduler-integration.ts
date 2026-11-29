import { createAdaptiveFrameScheduler } from "@arsenal/graphics";

export function bindAdaptiveLoop(
  canvas: HTMLCanvasElement,
  renderFrame: (dtMs: number) => void,
) {
  const scheduler = createAdaptiveFrameScheduler({
    quality: "balanced",
    activeFps: 60,
    idleFps: 15,
    lightsOffIdleFps: 8,
    settleDelayMs: 1200,
  });

  const onPointer = () => scheduler.wake("pointer");
  const onVisibility = () => scheduler.setHidden(document.hidden);

  canvas.addEventListener("pointermove", onPointer, { passive: true });
  canvas.addEventListener("wheel", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);

  let raf = 0;
  let prev = performance.now();
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!scheduler.shouldRenderFrame(now)) return;
    const dt = now - prev;
    prev = now;
    renderFrame(dt);
    scheduler.markRendered(now);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("wheel", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
