# EasyGas colour tokens

`packages/design-system/colours.ts` is the single typed source. `packages/design-system/native.ts` projects native aliases; `node --import tsx scripts/generate-colours.ts` generates web CSS and `--check` enforces parity. Existing providers/preference stores remain authoritative. No Tailwind installation, new dependency or second theme store is introduced.

Brand primitives are exact. `paletteTextMuted` retains the supplied#829087; semantic `textMuted`/placeholder use accessible variants. Primary fills use `onPrimary`; lime/orange use `onAccent`/`onOrange`; forest uses `onBrand`. Dark normal links use#79DD99 because exact action-primary#24A653 is4.456 on a secondary surface. Decorative borders are preserved; input/control boundaries use `controlBorder`. Disabled labels remain readable. Native aliases: text→foreground,muted→textSecondary,primary/button→actionPrimary,onButton→onPrimary,elevated→surfaceElevated. Retained CSS names are compatibility bridges, not a second palette.

## Exact primitives

| Brand | HEX |
|---|---|
| forest | #003D2B |
| primary | #087C35 |
| lime | #96C619 |
| orange | #FF7900 |
| deep | #005C32 |
| white | #FFFFFF |

| Operational primitive | HEX |
|---|---|
| success | #15803D |
| warning | #D97706 |
| error | #DC2626 |
| information | #2563EB |
| neutral | #64748B |
| rewards | #EAB308 |

## Exact theme and derived values

| Semantic token | Light | Dark |
|---|---|---|
| brandSurface | #003D2B | #003D2B |
| brandSecondary | #005C32 | #005C32 |
| flame | #FF7900 | #FF7900 |
| brandAccent | #96C619 | #96C619 |
| background | #F5F8F6 | #0B1712 |
| surface | #FFFFFF | #12231B |
| surfaceSecondary | #F0F5F1 | #1A3025 |
| surfaceElevated | #FFFFFF | #1A3025 |
| foreground | #10271E | #F2F7F3 |
| textSecondary | #53675D | #A7B9AE |
| paletteTextMuted | #829087 | #829087 |
| textMuted | #5F7367 | #9AAFA2 |
| border | #DFE7E1 | #2B4035 |
| controlBorder | #7C9083 | #748C7D |
| input | #F8FAF9 | #1A3025 |
| selected | #E5F3E7 | #1D402B |
| actionPrimary | #087C35 | #24A653 |
| onPrimary | #FFFFFF | #061B10 |
| actionHover | #06672C | #47BB70 |
| actionPressed | #005C32 | #64CE86 |
| actionDisabled | #DFE7E1 | #2B4035 |
| onDisabled | #53675D | #A7B9AE |
| sidebar | #003D2B | #062B20 |
| sidebarForeground | #F2F7F3 | #F2F7F3 |
| sidebarMuted | #BDD0C4 | #BDD0C4 |
| sidebarSelected | #14583B | #164B32 |
| sidebarHover | #0E4D35 | #123D2B |
| accent | #96C619 | #96C619 |
| onAccent | #10271E | #10271E |
| onOrange | #10271E | #10271E |
| onBrand | #FFFFFF | #FFFFFF |
| inverseText | #F2F7F3 | #F2F7F3 |
| brandMuted | #D7E8DC | #D7E8DC |
| focusRing | #087C35 | #79DD99 |
| link | #087C35 | #79DD99 |
| linkHover | #005C32 | #A4EDBA |
| placeholder | #5F7367 | #A7B9AE |
| selection | #CDE9D1 | #225C37 |
| selectionText | #10271E | #F2F7F3 |
| overlay | #001A10B8 | #000D08CC |
| shadow | #001A101F | #00000040 |
| shadowStrong | #001A1040 | #00000066 |
| skeleton | #DFE7E1 | #2B4035 |
| success | #126B32 | #90E2A9 |
| successBackground | #EAF7ED | #123C25 |
| successBorder | #518A63 | #5DA779 |
| warning | #7A4300 | #FFD18A |
| warningBackground | #FFF4D8 | #3B2C13 |
| warningBorder | #9F6500 | #B48E47 |
| error | #B91C1C | #FFB5B5 |
| errorBackground | #FEECEC | #431E23 |
| errorBorder | #C54B4B | #CB7C85 |
| information | #1D4ED8 | #B1CFFF |
| informationBackground | #EAF2FF | #172F4E |
| informationBorder | #3769B8 | #7198D0 |
| neutral | #526176 | #C2CEDF |
| neutralBackground | #EEF2F6 | #25303D |
| neutralBorder | #728195 | #8799AE |
| rewards | #765400 | #FFE394 |
| rewardsBackground | #FFF7D1 | #3D3212 |
| rewardsBorder | #92730D | #B7A05B |
| chart1 | #087C35 | #59CB81 |
| chart2 | #2563EB | #8AB4FF |
| chart3 | #7C3DB5 | #CA9DEB |
| chart4 | #A64B00 | #F9B66C |
| chart5 | #006C74 | #72CFD6 |
| chart6 | #A12B50 | #F79AB7 |
| chart7 | #876000 | #E5C16C |
| chart8 | #53675D | #A7B9AE |
| chartGrid | #7C9083 | #748C7D |
| chartText | #53675D | #A7B9AE |
| loaderTrack | #D9F9CC | #345B40 |
| loaderActive | #109B00 | #39C660 |
| loaderEnd | #70C900 | #87D931 |
| loaderDisc | #FFFFFF | #102B22 |
| loaderHalo | #99EF68 | #65EF83 |
| loaderOrange | #FF7900 | #FF7900 |

## Gradients

- signature: 135deg, #003D2B, #087C35
- energy: 135deg, #087C35, #96C619
- premium: 135deg, #062B20, #10271E
- rewards: 135deg, #FFD76A, #FFF3C4

## Executed contrast measurements

88/88 qualified pairs pass. Supplied primitives remain intact; accessible semantic variants repair foreground usage. Contextual navigation focus uses lime on forest/selected surfaces and onPrimary on primary navigation. Existing outline widths/offsets are unchanged. The initial failed dark text case remains in evidence/contrast-before-link-fix.json. Original artwork, loaders, provider marks and decorative accents are not normal text/control foregrounds. This table does not certify every rendered/device state.

| Case | Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|---|
| COL16-AA-light-foreground-surface | #10271E | #FFFFFF | 15.778 | 4.5 | PASS |
| COL16-AA-light-foreground-background | #10271E | #F5F8F6 | 14.756 | 4.5 | PASS |
| COL16-AA-light-textSecondary-surface | #53675D | #FFFFFF | 6.059 | 4.5 | PASS |
| COL16-AA-light-textMuted-surface | #5F7367 | #FFFFFF | 5.079 | 4.5 | PASS |
| COL16-AA-light-placeholder-input | #5F7367 | #F8FAF9 | 4.845 | 4.5 | PASS |
| COL16-AA-light-onPrimary-actionPrimary | #FFFFFF | #087C35 | 5.323 | 4.5 | PASS |
| COL16-AA-light-onPrimary-actionHover | #FFFFFF | #06672C | 7.037 | 4.5 | PASS |
| COL16-AA-light-onPrimary-actionPressed | #FFFFFF | #005C32 | 8.149 | 4.5 | PASS |
| COL16-AA-light-onAccent-accent | #10271E | #96C619 | 7.805 | 4.5 | PASS |
| COL16-AA-light-sidebarForeground-sidebar | #F2F7F3 | #003D2B | 11.381 | 4.5 | PASS |
| COL16-AA-light-sidebarMuted-sidebar | #BDD0C4 | #003D2B | 7.627 | 4.5 | PASS |
| COL16-AA-light-sidebarForeground-sidebarSelected | #F2F7F3 | #14583B | 7.785 | 4.5 | PASS |
| COL16-AA-light-controlBorder-input | #7C9083 | #F8FAF9 | 3.245 | 3 | PASS |
| COL16-AA-light-controlBorder-surface | #7C9083 | #FFFFFF | 3.401 | 3 | PASS |
| COL16-AA-light-focusRing-input | #087C35 | #F8FAF9 | 5.078 | 3 | PASS |
| COL16-AA-light-link-surface | #087C35 | #FFFFFF | 5.323 | 4.5 | PASS |
| COL16-AA-light-link-surfaceSecondary | #087C35 | #F0F5F1 | 4.826 | 4.5 | PASS |
| COL16-AA-light-onOrange-flame | #10271E | #FF7900 | 6.001 | 4.5 | PASS |
| COL16-AA-light-onBrand-brandSurface | #FFFFFF | #003D2B | 12.336 | 4.5 | PASS |
| COL16-AA-light-brandMuted-brandSurface | #D7E8DC | #003D2B | 9.672 | 4.5 | PASS |
| COL16-AA-light-onDisabled-actionDisabled | #53675D | #DFE7E1 | 4.805 | 4.5 | PASS |
| COL16-AA-light-success-successBackground | #126B32 | #EAF7ED | 5.993 | 4.5 | PASS |
| COL16-AA-light-successBorder-successBackground | #518A63 | #EAF7ED | 3.683 | 3 | PASS |
| COL16-AA-light-warning-warningBackground | #7A4300 | #FFF4D8 | 7.293 | 4.5 | PASS |
| COL16-AA-light-warningBorder-warningBackground | #9F6500 | #FFF4D8 | 4.425 | 3 | PASS |
| COL16-AA-light-error-errorBackground | #B91C1C | #FEECEC | 5.676 | 4.5 | PASS |
| COL16-AA-light-errorBorder-errorBackground | #C54B4B | #FEECEC | 4.11 | 3 | PASS |
| COL16-AA-light-information-informationBackground | #1D4ED8 | #EAF2FF | 5.95 | 4.5 | PASS |
| COL16-AA-light-informationBorder-informationBackground | #3769B8 | #EAF2FF | 4.811 | 3 | PASS |
| COL16-AA-light-neutral-neutralBackground | #526176 | #EEF2F6 | 5.605 | 4.5 | PASS |
| COL16-AA-light-neutralBorder-neutralBackground | #728195 | #EEF2F6 | 3.529 | 3 | PASS |
| COL16-AA-light-rewards-rewardsBackground | #765400 | #FFF7D1 | 6.41 | 4.5 | PASS |
| COL16-AA-light-rewardsBorder-rewardsBackground | #92730D | #FFF7D1 | 4.161 | 3 | PASS |
| COL16-AA-light-chart1-surface | #087C35 | #FFFFFF | 5.323 | 3 | PASS |
| COL16-AA-light-chart2-surface | #2563EB | #FFFFFF | 5.169 | 3 | PASS |
| COL16-AA-light-chart3-surface | #7C3DB5 | #FFFFFF | 6.579 | 3 | PASS |
| COL16-AA-light-chart4-surface | #A64B00 | #FFFFFF | 5.789 | 3 | PASS |
| COL16-AA-light-chart5-surface | #006C74 | #FFFFFF | 6.182 | 3 | PASS |
| COL16-AA-light-chart6-surface | #A12B50 | #FFFFFF | 7.055 | 3 | PASS |
| COL16-AA-light-chart7-surface | #876000 | #FFFFFF | 5.671 | 3 | PASS |
| COL16-AA-light-chart8-surface | #53675D | #FFFFFF | 6.059 | 3 | PASS |
| COL16-AA-dark-foreground-surface | #F2F7F3 | #12231B | 15.113 | 4.5 | PASS |
| COL16-AA-dark-foreground-background | #F2F7F3 | #0B1712 | 16.913 | 4.5 | PASS |
| COL16-AA-dark-textSecondary-surface | #A7B9AE | #12231B | 7.952 | 4.5 | PASS |
| COL16-AA-dark-textMuted-surface | #9AAFA2 | #12231B | 7.042 | 4.5 | PASS |
| COL16-AA-dark-placeholder-input | #A7B9AE | #1A3025 | 6.826 | 4.5 | PASS |
| COL16-AA-dark-onPrimary-actionPrimary | #061B10 | #24A653 | 5.678 | 4.5 | PASS |
| COL16-AA-dark-onPrimary-actionHover | #061B10 | #47BB70 | 7.346 | 4.5 | PASS |
| COL16-AA-dark-onPrimary-actionPressed | #061B10 | #64CE86 | 9.142 | 4.5 | PASS |
| COL16-AA-dark-onAccent-accent | #10271E | #96C619 | 7.805 | 4.5 | PASS |
| COL16-AA-dark-sidebarForeground-sidebar | #F2F7F3 | #062B20 | 14.099 | 4.5 | PASS |
| COL16-AA-dark-sidebarMuted-sidebar | #BDD0C4 | #062B20 | 9.448 | 4.5 | PASS |
| COL16-AA-dark-sidebarForeground-sidebarSelected | #F2F7F3 | #164B32 | 9.285 | 4.5 | PASS |
| COL16-AA-dark-controlBorder-input | #748C7D | #1A3025 | 3.877 | 3 | PASS |
| COL16-AA-dark-controlBorder-surface | #748C7D | #12231B | 4.517 | 3 | PASS |
| COL16-AA-dark-focusRing-input | #79DD99 | #1A3025 | 8.447 | 3 | PASS |
| COL16-AA-dark-link-surface | #79DD99 | #12231B | 9.841 | 4.5 | PASS |
| COL16-AA-dark-link-surfaceSecondary | #79DD99 | #1A3025 | 8.447 | 4.5 | PASS |
| COL16-AA-dark-onOrange-flame | #10271E | #FF7900 | 6.001 | 4.5 | PASS |
| COL16-AA-dark-onBrand-brandSurface | #FFFFFF | #003D2B | 12.336 | 4.5 | PASS |
| COL16-AA-dark-brandMuted-brandSurface | #D7E8DC | #003D2B | 9.672 | 4.5 | PASS |
| COL16-AA-dark-onDisabled-actionDisabled | #A7B9AE | #2B4035 | 5.401 | 4.5 | PASS |
| COL16-AA-dark-success-successBackground | #90E2A9 | #123C25 | 8.028 | 4.5 | PASS |
| COL16-AA-dark-successBorder-successBackground | #5DA779 | #123C25 | 4.279 | 3 | PASS |
| COL16-AA-dark-warning-warningBackground | #FFD18A | #3B2C13 | 9.475 | 4.5 | PASS |
| COL16-AA-dark-warningBorder-warningBackground | #B48E47 | #3B2C13 | 4.436 | 3 | PASS |
| COL16-AA-dark-error-errorBackground | #FFB5B5 | #431E23 | 8.649 | 4.5 | PASS |
| COL16-AA-dark-errorBorder-errorBackground | #CB7C85 | #431E23 | 4.667 | 3 | PASS |
| COL16-AA-dark-information-informationBackground | #B1CFFF | #172F4E | 8.524 | 4.5 | PASS |
| COL16-AA-dark-informationBorder-informationBackground | #7198D0 | #172F4E | 4.574 | 3 | PASS |
| COL16-AA-dark-neutral-neutralBackground | #C2CEDF | #25303D | 8.406 | 4.5 | PASS |
| COL16-AA-dark-neutralBorder-neutralBackground | #8799AE | #25303D | 4.588 | 3 | PASS |
| COL16-AA-dark-rewards-rewardsBackground | #FFE394 | #3D3212 | 10.02 | 4.5 | PASS |
| COL16-AA-dark-rewardsBorder-rewardsBackground | #B7A05B | #3D3212 | 4.925 | 3 | PASS |
| COL16-AA-dark-chart1-surface | #59CB81 | #12231B | 8.022 | 3 | PASS |
| COL16-AA-dark-chart2-surface | #8AB4FF | #12231B | 7.842 | 3 | PASS |
| COL16-AA-dark-chart3-surface | #CA9DEB | #12231B | 7.437 | 3 | PASS |
| COL16-AA-dark-chart4-surface | #F9B66C | #12231B | 9.31 | 3 | PASS |
| COL16-AA-dark-chart5-surface | #72CFD6 | #12231B | 9.058 | 3 | PASS |
| COL16-AA-dark-chart6-surface | #F79AB7 | #12231B | 8.004 | 3 | PASS |
| COL16-AA-dark-chart7-surface | #E5C16C | #12231B | 9.498 | 3 | PASS |
| COL16-AA-dark-chart8-surface | #A7B9AE | #12231B | 7.952 | 3 | PASS |
| COL16-AA-light-navigation-forest-focus | #96C619 | #003D2B | 6.102 | 3 | PASS |
| COL16-AA-light-navigation-selected-focus | #96C619 | #14583B | 4.174 | 3 | PASS |
| COL16-AA-light-navigation-primary-focus | #FFFFFF | #087C35 | 5.323 | 3 | PASS |
| COL16-AA-dark-navigation-forest-focus | #96C619 | #062B20 | 7.56 | 3 | PASS |
| COL16-AA-dark-navigation-selected-focus | #96C619 | #164B32 | 4.979 | 3 | PASS |
| COL16-AA-dark-navigation-primary-focus | #061B10 | #24A653 | 5.678 | 3 | PASS |
