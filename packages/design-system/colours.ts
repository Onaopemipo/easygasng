/** Approved EasyGas colour primitives. Do not adjust these to repair contrast:
 * use the semantic foreground/control aliases below instead. No preference state. */
export const brand = {
  forest: '#003D2B', primary: '#087C35', lime: '#96C619', orange: '#FF7900',
  deep: '#005C32', white: '#FFFFFF',
} as const;
export const operational = {
  success: '#15803D', warning: '#D97706', error: '#DC2626', information: '#2563EB',
  neutral: '#64748B', rewards: '#EAB308',
} as const;
export const gradients = {
  signature: ['135deg', brand.forest, brand.primary],
  energy: ['135deg', brand.primary, brand.lime],
  premium: ['135deg', '#062B20', '#10271E'],
  rewards: ['135deg', '#FFD76A', '#FFF3C4'],
} as const;
const light = {
  brandSurface: brand.forest, brandSecondary: brand.deep, flame: brand.orange, brandAccent: brand.lime,
  background: '#F5F8F6', surface: '#FFFFFF', surfaceSecondary: '#F0F5F1',
  surfaceElevated: '#FFFFFF', foreground: '#10271E', textSecondary: '#53675D',
  paletteTextMuted: '#829087', textMuted: '#5F7367', border: '#DFE7E1',
  controlBorder: '#7C9083', input: '#F8FAF9', selected: '#E5F3E7',
  actionPrimary: '#087C35', onPrimary: '#FFFFFF', actionHover: '#06672C',
  actionPressed: '#005C32', actionDisabled: '#DFE7E1', onDisabled: '#53675D',
  sidebar: '#003D2B', sidebarForeground: '#F2F7F3', sidebarMuted: '#BDD0C4',
  sidebarSelected: '#14583B', sidebarHover: '#0E4D35', accent: '#96C619',
  onAccent: '#10271E', onOrange: '#10271E', onBrand: '#FFFFFF',
  inverseText: '#F2F7F3', brandMuted: '#D7E8DC', focusRing: '#087C35',
  link: '#087C35', linkHover: '#005C32', placeholder: '#5F7367',
  selection: '#CDE9D1', selectionText: '#10271E', overlay: '#001A10B8',
  shadow: '#001A101F', shadowStrong: '#001A1040', skeleton: '#DFE7E1',
  success: '#126B32', successBackground: '#EAF7ED', successBorder: '#518A63',
  warning: '#7A4300', warningBackground: '#FFF4D8', warningBorder: '#9F6500',
  error: '#B91C1C', errorBackground: '#FEECEC', errorBorder: '#C54B4B',
  information: '#1D4ED8', informationBackground: '#EAF2FF', informationBorder: '#3769B8',
  neutral: '#526176', neutralBackground: '#EEF2F6', neutralBorder: '#728195',
  rewards: '#765400', rewardsBackground: '#FFF7D1', rewardsBorder: '#92730D',
  chart1: '#087C35', chart2: '#2563EB', chart3: '#7C3DB5', chart4: '#A64B00',
  chart5: '#006C74', chart6: '#A12B50', chart7: '#876000', chart8: '#53675D',
  chartGrid: '#7C9083', chartText: '#53675D',
  loaderTrack: '#D9F9CC', loaderActive: '#109B00', loaderEnd: '#70C900',
  loaderDisc: '#FFFFFF', loaderHalo: '#99EF68', loaderOrange: '#FF7900',
};
export type SemanticColour = keyof typeof light;
export type SemanticColours = Record<SemanticColour, string>;
export type ColourMode = 'light' | 'dark';
const dark: SemanticColours = {
  ...light,
  background: '#0B1712', surface: '#12231B', surfaceSecondary: '#1A3025',
  surfaceElevated: '#1A3025', foreground: '#F2F7F3', textSecondary: '#A7B9AE',
  paletteTextMuted: '#829087', textMuted: '#9AAFA2', border: '#2B4035',
  controlBorder: '#748C7D', input: '#1A3025', selected: '#1D402B',
  actionPrimary: '#24A653', onPrimary: '#061B10', actionHover: '#47BB70',
  actionPressed: '#64CE86', actionDisabled: '#2B4035', onDisabled: '#A7B9AE',
  sidebar: '#062B20', sidebarSelected: '#164B32', sidebarHover: '#123D2B',
  focusRing: '#79DD99', link: '#79DD99', linkHover: '#A4EDBA',
  placeholder: '#A7B9AE', selection: '#225C37', selectionText: '#F2F7F3',
  overlay: '#000D08CC', shadow: '#00000040', shadowStrong: '#00000066',
  skeleton: '#2B4035', success: '#90E2A9', successBackground: '#123C25', successBorder: '#5DA779',
  warning: '#FFD18A', warningBackground: '#3B2C13', warningBorder: '#B48E47',
  error: '#FFB5B5', errorBackground: '#431E23', errorBorder: '#CB7C85',
  information: '#B1CFFF', informationBackground: '#172F4E', informationBorder: '#7198D0',
  neutral: '#C2CEDF', neutralBackground: '#25303D', neutralBorder: '#8799AE',
  rewards: '#FFE394', rewardsBackground: '#3D3212', rewardsBorder: '#B7A05B',
  chart1: '#59CB81', chart2: '#8AB4FF', chart3: '#CA9DEB', chart4: '#F9B66C',
  chart5: '#72CFD6', chart6: '#F79AB7', chart7: '#E5C16C', chart8: '#A7B9AE',
  chartGrid: '#748C7D', chartText: '#A7B9AE',
  loaderTrack: '#345B40', loaderActive: '#39C660', loaderEnd: '#87D931',
  loaderDisc: '#102B22', loaderHalo: '#65EF83',
};
export const themeColours: Record<ColourMode, SemanticColours> = { light, dark };
export const chartSeries = (mode: ColourMode) => {
  const c = themeColours[mode];
  return [c.chart1,c.chart2,c.chart3,c.chart4,c.chart5,c.chart6,c.chart7,c.chart8];
};
