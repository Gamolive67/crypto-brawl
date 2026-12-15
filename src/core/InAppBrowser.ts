import { Save } from './Storage';

const IN_APP =
  /FBAN|FBAV|FB_IAB|Instagram|Twitter|TelegramWebview|Telegram|Line\/|MicroMessenger|Snapchat|; wv\)/i;
export const isInAppBrowser = (): boolean => IN_APP.test(navigator.userAgent);
export const isIOS = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = (): boolean =>
  (navigator as any).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: fullscreen)').matches;

function banner(
  html: string,
  pos: 'top' | 'bottom',
  actions: { label: string; fn: (b: HTMLButtonElement) => void }[],
): HTMLElement {
  const d = document.createElement('div');
  d.className = 'cpb-banner ' + pos;
  const s = document.createElement('span');
  s.innerHTML = html;
  d.appendChild(s);
  for (const a of actions) {
    const b = document.createElement('button');
    b.textContent = a.label;
    b.onclick = () => a.fn(b);
    d.appendChild(b);
  }
  document.body.appendChild(d);
  return d;
}

/** In-app webviews (Telegram, X, Instagram, Facebook) usually block fullscreen/orientation lock. */
export function showInAppBanner(): void {
  if (!isInAppBrowser()) return;
  const el = banner('For the best full-screen experience, open in your browser', 'top', [
    {
      label: 'Open in browser',
      fn: (b) => {
        const url = location.href;
        if (/android/i.test(navigator.userAgent)) {
          location.href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=${location.protocol.replace(':', '')};action=android.intent.action.VIEW;end`;
        }
        navigator.clipboard
          ?.writeText(url)
          .then(() => (b.textContent = 'Link copied!'))
          .catch(() => (b.textContent = 'Copy the link manually'));
      },
    },
    { label: 'X', fn: () => el.remove() },
  ]);
}
/** iPhone Safari cannot go fullscreen: one-time Add to Home Screen tip (hidden when standalone). */
export function showIosTip(): void {
  if (!isIOS() || isStandalone() || Save.data.iosTipDismissed || isInAppBrowser()) return;
  const el = banner(
    'Add to Home Screen for full screen: tap <b>Share</b> &#x2B06;&#xFE0E; then <b>Add to Home Screen</b>',
    'bottom',
    [
      {
        label: 'Got it',
        fn: () => {
          Save.data.iosTipDismissed = true;
          Save.commit();
          el.remove();
        },
      },
    ],
  );
}
