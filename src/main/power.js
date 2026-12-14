// Lock, unlock, sleep and wake → 'away' messages for the renderer's clock.
const EVENTS = { 'lock-screen': 'lock', 'unlock-screen': 'unlock', suspend: 'suspend', resume: 'resume' };

export function wirePower(powerMonitor, send) {
  for (const [event, kind] of Object.entries(EVENTS)) powerMonitor.on(event, () => send(kind));
}
