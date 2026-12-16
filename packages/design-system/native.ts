import {themeColours, type ColourMode} from './colours';
/** Compatibility aliases for existing native components; no OS/preference state. */
export function nativePalette(mode: ColourMode) {
  const c = themeColours[mode];
  return {...c, text:c.foreground, muted:c.textSecondary, primary:c.actionPrimary,
    elevated:c.surfaceElevated, button:c.actionPrimary, onButton:c.onPrimary,
    chart:c.chart1};
}
export const nativePalettes = {light:nativePalette('light'), dark:nativePalette('dark')};
