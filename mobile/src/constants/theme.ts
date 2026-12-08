import type { ThemeConfig } from '@coinbase/cds-mobile/core/theme';
import { defaultTheme } from '@coinbase/cds-mobile/themes/defaultTheme';
import { Platform } from 'react-native';

const systemFont = Platform.select({ ios: 'System', default: 'sans-serif' });
const systemFontFamily = Object.fromEntries(
  Object.keys(defaultTheme.fontFamily).map((name) => [name, systemFont]),
) as typeof defaultTheme.fontFamily;

const lightInk = `rgb(${defaultTheme.lightSpectrum.gray100})`;
const darkInk = `rgb(${defaultTheme.darkSpectrum.gray100})`;

export const tejeTheme: ThemeConfig = {
  ...defaultTheme,
  id: 'teje',
  fontFamily: systemFontFamily,
  lightColor: {
    ...defaultTheme.lightColor,
    fgPrimary: lightInk,
    bgPrimary: lightInk,
    bgPrimaryWash: `rgb(${defaultTheme.lightSpectrum.gray5})`,
    bgLinePrimary: lightInk,
    bgLinePrimarySubtle: `rgb(${defaultTheme.lightSpectrum.gray30})`,
  },
  darkColor: {
    ...defaultTheme.darkColor,
    fgPrimary: darkInk,
    bgPrimary: darkInk,
    bgPrimaryWash: `rgb(${defaultTheme.darkSpectrum.gray5})`,
    bgLinePrimary: darkInk,
    bgLinePrimarySubtle: `rgb(${defaultTheme.darkSpectrum.gray30})`,
  },
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
