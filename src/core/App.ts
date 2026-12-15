import type { FullscreenManager } from './FullscreenManager';
import type { OrientationManager } from './OrientationManager';
import type { WakeLock } from './WakeLock';

/** Global singletons created in main.ts. */
export const app: {
  orient: OrientationManager;
  fullscreen: FullscreenManager;
  wake: WakeLock;
  audioFiles: string[];
  hasHero: boolean;
  started: boolean;
} = {
  orient: undefined as unknown as OrientationManager,
  fullscreen: undefined as unknown as FullscreenManager,
  wake: undefined as unknown as WakeLock,
  audioFiles: [],
  hasHero: false,
  started: false,
};
