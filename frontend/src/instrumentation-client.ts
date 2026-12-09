/**
 * instrumentation-client.ts
 *
 * Runs BEFORE React hydration begins (Next.js 15.3+ file convention).
 * Patches console.error once here so the bis_skin_checked hydration noise
 * from the BIS browser extension is silenced across every page and component,
 * without touching any React component or suppressing real errors.
 */

const _origError = console.error.bind(console);

console.error = (...args: unknown[]) => {
  // The extension injects bis_skin_checked="1" on every <div> before React
  // hydrates. React sees a server/client attribute mismatch and fires this
  // error. It is entirely harmless — suppress only this specific pattern.
  const first = typeof args[0] === 'string' ? args[0] : '';
  const isBisNoise =
    first.includes('bis_skin_checked') ||
    args.some((a) => typeof a === 'string' && a.includes('bis_skin_checked'));

  if (isBisNoise) return;

  _origError(...args);
};
