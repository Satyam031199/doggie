// Hides the dog while a full-screen app, game, video or presentation is up.
// Windows reports this through shell32's SHQueryUserNotificationState.
const HIDE_STATES = new Set([2, 3, 4]); // QUNS_BUSY, QUNS_RUNNING_D3D_FULL_SCREEN, QUNS_PRESENTATION_MODE

export const shouldHide = (state) => HIDE_STATES.has(state);

export function createFullscreenWatcher({ query, onChange }) {
  let hidden = false;
  return {
    poll() {
      let state = null;
      try { state = query(); } catch { state = null; }
      const next = shouldHide(state);
      if (next !== hidden) { hidden = next; onChange(hidden); }
    },
    isHidden: () => hidden,
  };
}

// Returns a query function, or null where it isn't available (not Windows,
// or the FFI module failed to load). Never throws.
export async function windowsNotificationStateQuery() {
  if (process.platform !== 'win32') return null;
  try {
    const { default: koffi } = await import('koffi');
    const shell32 = koffi.load('shell32.dll');
    const fn = shell32.func('long __stdcall SHQueryUserNotificationState(_Out_ int *pquns)');
    return () => {
      const out = [0];
      return fn(out) === 0 ? out[0] : null;
    };
  } catch (err) {
    console.error('full-screen detection unavailable', err);
    return null;
  }
}
