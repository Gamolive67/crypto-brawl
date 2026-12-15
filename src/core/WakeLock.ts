export class WakeLock {
  private sentinel: { release: () => Promise<void> } | null = null;
  private wanted = false;
  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (this.wanted && document.visibilityState === 'visible') void this.request();
    });
  }
  async request(): Promise<void> {
    this.wanted = true;
    try {
      const nav = navigator as any;
      if (nav.wakeLock?.request) this.sentinel = await nav.wakeLock.request('screen');
    } catch {
      /* unsupported or denied */
    }
  }
  async release(): Promise<void> {
    this.wanted = false;
    try {
      await this.sentinel?.release();
    } catch {
      /* ignore */
    }
    this.sentinel = null;
  }
}
