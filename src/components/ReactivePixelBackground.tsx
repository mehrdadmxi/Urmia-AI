import { useEffect, useRef } from 'react';
import type { AppTheme } from '../lib/models';
import savedOptions from '../vendor/reactive-pixel-field/reactive-pixel-field.options.js';
import { mountReactivePixelField } from '../vendor/reactive-pixel-field/src/reactive-pixel-field.js';
import '../vendor/reactive-pixel-field/src/styles.css';
import type { ReactivePixelFieldController } from '../vendor/reactive-pixel-field/types';

interface ReactivePixelBackgroundProps {
  theme: AppTheme;
}

const DARK_PALETTE: [string, string, string, string] = [
  '#34392d',
  '#787f69',
  '#e7edce',
  '#d9fd78',
];

const LIGHT_PALETTE: [string, string, string, string] = [
  '#cfd7c4',
  '#9aa888',
  '#5e7045',
  '#426812',
];

function isInteractiveOrContentTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, label, article, aside, header, [role="dialog"], [data-pixel-block="true"]'
    )
  );
}

export function ReactivePixelBackground({
  theme,
}: ReactivePixelBackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ReactivePixelFieldController | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const initialPalette =
      theme === 'dark'
        ? (savedOptions.palette ?? DARK_PALETTE)
        : LIGHT_PALETTE;

    const controller = mountReactivePixelField(host, {
      ...savedOptions,
      palette: initialPalette,
      ambientIntensity:
        theme === 'dark' ? (savedOptions.ambientIntensity ?? 0.7) : 0.55,
    });
    controllerRef.current = controller;

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (e.target === host || e.pointerType === 'touch') return;
      if (isInteractiveOrContentTarget(e.target)) return;
      host.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: e.clientX,
          clientY: e.clientY,
          pointerType: e.pointerType,
          pointerId: e.pointerId,
          buttons: 0,
        })
      );
    };

    const handleWindowClick = (e: MouseEvent) => {
      if (e.target === host) return;
      if (isInteractiveOrContentTarget(e.target)) return;
      const selection = window.getSelection()?.toString();
      if (selection && selection.length > 0) return;
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      controller.pulse(e.clientX / width, e.clientY / height, 0.9);
    };

    const handleWindowDoubleClick = (e: MouseEvent) => {
      if (e.target === host) return;
      if (isInteractiveOrContentTarget(e.target)) return;
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      controller.burst(e.clientX / width, e.clientY / height);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, {
      passive: true,
    });
    window.addEventListener('click', handleWindowClick);
    window.addEventListener('dblclick', handleWindowDoubleClick);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('click', handleWindowClick);
      window.removeEventListener('dblclick', handleWindowDoubleClick);
      controllerRef.current = null;
      controller.destroy();
    };
  }, []);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controller.update({
      palette:
        theme === 'dark'
          ? (savedOptions.palette ?? DARK_PALETTE)
          : LIGHT_PALETTE,
      ambientIntensity:
        theme === 'dark' ? (savedOptions.ambientIntensity ?? 0.7) : 0.55,
    });
  }, [theme]);

  return (
    <div
      className="fixed inset-0 z-0 bg-[radial-gradient(circle_at_top,_#f8faf5_0%,_#e9eee3_100%)] dark:bg-none dark:bg-[#090b08] transition-colors duration-200"
    >
      <div ref={hostRef} className="h-full w-full" />
    </div>
  );
}
