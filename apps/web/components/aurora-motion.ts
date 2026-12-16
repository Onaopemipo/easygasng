/** Aurora/MUI's normal dialog timing. Close guards remain in the owning dialog. */
export async function finishAuroraDialogExit(panel: HTMLElement | null) {
  const backdrop = panel?.closest<HTMLElement>(".modal-backdrop");
  if (!backdrop || typeof backdrop.animate !== "function") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const animation = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 195,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
    fill: "forwards",
  });
  try { await animation.finished; } catch { /* Owner unmounted or navigation won. */ }
  return () => animation.cancel();
}
