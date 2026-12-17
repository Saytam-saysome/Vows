/**
 * Slowly shifting warm gradient + soft drifting glows, fixed behind the
 * signed-in views (dashboard, workspace, guest portal) so the canvas never
 * feels blank. Decorative only; animations stop with prefers-reduced-motion.
 */
export function AmbientBackground() {
  return (
    <div className="ambient-bg fixed inset-0 -z-10 pointer-events-none overflow-hidden" aria-hidden="true">
      <span className="ambient-blob ambient-blob-a" />
      <span className="ambient-blob ambient-blob-b" />
      <span className="ambient-blob ambient-blob-c" />
    </div>
  );
}
