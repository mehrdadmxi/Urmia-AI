export interface ReactivePixelFieldOptions {
  schemaVersion?: number;
  touchMode?: 'scroll' | 'interact';
  ariaLabel?: string;
  gridSize?: number;
  fillSize?: number;
  cellShape?: 'square' | 'rounded' | 'circle';
  palette?: [string, string, string, string] | string[];
  ambientMotion?: boolean;
  motionSpeed?: number;
  ambientIntensity?: number;
  pointerTrail?: boolean;
  waveEnabled?: boolean;
  waveRadius?: number;
  burstEnabled?: boolean;
  autoCrawler?: boolean;
  dprCap?: number;
  [key: string]: unknown;
}

export interface ReactivePixelFieldController {
  update: (
    nextOptions?: Partial<ReactivePixelFieldOptions>,
    flags?: { restartIntro?: boolean }
  ) => ReactivePixelFieldController;
  pulse: (x?: number, y?: number, strength?: number) => ReactivePixelFieldController;
  burst: (x?: number, y?: number) => ReactivePixelFieldController;
  getState: () => Record<string, unknown>;
  destroy: () => void;
}
