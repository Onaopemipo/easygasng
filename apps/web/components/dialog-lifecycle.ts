/** Keep nested dialogs from unlocking the page or closing their parent. */
const panels: HTMLElement[] = [];
let locks = 0;
let originalOverflow = "";
export function lockDialogScroll() {
  if (locks++ === 0) {
    originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) document.body.style.overflow = originalOverflow;
  };
}
export function registerDialog(panel: HTMLElement) {
  panels.push(panel);
  return () => { const index = panels.indexOf(panel); if (index !== -1) panels.splice(index, 1); };
}
export function isTopDialog(panel: HTMLElement | null) {
  return !!panel && panels.at(-1) === panel;
}
