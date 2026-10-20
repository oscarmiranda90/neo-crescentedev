import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { OliCanvas } from './renderer.js';
import type { OliOptions, OliState } from './renderer.js';

export type { OliState };
export interface OliProps extends OliOptions {
  size?: number;
  className?: string;
  label?: string;
}
export interface OliHandle {
  lookAt(x: number, y: number): void;
}

export const Oli = forwardRef<OliHandle, OliProps>(function Oli({ state = 'idle', size = 240, speed = 1, dark = true, paused = false, particles = 1600, birth = false, awake = false, onBorn, className, label = 'Oli' }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<OliCanvas | null>(null);
  // Keep creation separate from state updates, including React Strict Mode remounts.
  const latest = useRef({ state, speed, dark, paused, awake, onBorn });
  latest.current = { state, speed, dark, paused, awake, onBorn };

  useImperativeHandle(ref, () => ({ lookAt: (x, y) => renderer.current?.lookAt(x, y) }), []);

  useEffect(() => {
    if (!canvas.current) return;
    const instance = new OliCanvas(canvas.current, { ...latest.current, onBorn: () => latest.current.onBorn?.(), particles, birth });
    renderer.current = instance;
    return () => { instance.destroy(); renderer.current = null; };
  }, [particles, birth]);

  useEffect(() => {
    renderer.current?.setOptions({ state, speed, dark, paused, awake });
  }, [state, speed, dark, paused, awake]);

  return <canvas
    ref={canvas}
    className={className}
    role="img"
    aria-label={label}
    style={{ display: 'block', width: size, height: 'auto', maxWidth: '100%', aspectRatio: '1' }}
  />;
});
