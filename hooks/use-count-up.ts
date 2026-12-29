import { useEffect, useRef, useState } from "react";

// Le chiffre part de la valeur affichée et rejoint la nouvelle. Immédiat si l'appareil demande moins d'animations.
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0);
  const shown = useRef(0);
  useEffect(() => {
    const from = shown.current;
    const show = (next: number) => { shown.current = next; setValue(next); };
    if (from === target || matchMedia("(prefers-reduced-motion: reduce)").matches) { show(target); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      show(progress === 1 ? target : from + (target - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}
