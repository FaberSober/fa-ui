import React, { createContext, useEffect } from 'react';
import { Fa } from '@ui/types';
import { useLocalStorageState } from "ahooks";
import { each } from "lodash";
import chroma from 'chroma-js';


const DEFAULT_PRIMARY_COLOR = '#2563eb';
const DARK_PRIMARY_COLOR = '#3b82f6';
const LEGACY_PRIMARY_COLOR = '#1890ff';

export interface ThemeLayoutContextProps {
  colorPrimary: string;
  setColorPrimary: (color: string) => void;
  themeDark: boolean;
  setThemeDark: (dark: boolean) => void;
}

export const ThemeLayoutContext = createContext<ThemeLayoutContextProps>({
  colorPrimary: DEFAULT_PRIMARY_COLOR,
  setColorPrimary: () => {},
  themeDark: false,
  setThemeDark: () => {},
});


const ThemeConfig = {
  light: {
    // 品牌色
    'primary-dark': '#1e40af',
    'primary-hover': '#3b82f6',

    // 基础背景
    'fa-bg-color': '#ffffff',
    'fa-bg-color1': '#f5f7fa',
    'fa-bg-color2': '#f1f5f9',

    // 交互背景
    'fa-bg-selected': '#eff6ff',
    'fa-bg-color-hover': '#f1f5f9',
    'fa-bg-color-highlight': '#2563eb',
    'fa-bg-color-highlight-hover': '#1d4ed8',
    'fa-hover-bg': '#f1f5f9',

    // 灰色层级
    'fa-bg-grey': '#f8fafc',
    'fa-bg-grey2': '#f1f5f9',
    'fa-bg-grey3': '#e2e8f0',
    'fa-bg-grey-darker': '#e2e8f0',

    // 布局背景
    'fa-bg-menu': '#e8efff',
    'fa-bg-layout': '#f5f6fa',
    'fa-bg-header': '#ffffff',
    'fa-bg-sidebar': '#f8fafc',
    'fa-bg-tabs': '#edf0f2',
    'fa-bg-list-controls': 'var(--fa-bg-color1)',
    'fa-bg-elevated': '#ffffff',

    // 表格背景
    'fa-bg-table-header': '#f0f3f7',
    'fa-bg-table-row': '#ffffff',
    'fa-bg-table-hover': '#f0f6ff',

    // 文字颜色
    'fa-text-color': '#1f2937',
    'fa-text-color2': '#475569',
    'fa-text-color-hover': '#0f172a',
    'fa-text-color-highlight': '#ffffff',
    'fa-text-color-selected': '#2563eb',
    'fa-text-color-light100': '#64748b',
    'fa-text-color-disable': '#94a3b8',
    'fa-subtitle-color': '#64748b',
    'fa-text-placeholder-color': '#737b89',
    'fa-table-empty-text-color': '#9ca3af',

    // 语义颜色
    'fa-color-success': '#15803d',
    'fa-color-warning': '#b45309',
    'fa-color-error': '#dc2626',
    'fa-color-info': '#2563eb',
    'fa-color-info-emphasis': '#1d4ed8',

    // 边框
    'fa-border-color': '#e5e7eb',
    'fa-input-border-color': '#cbd5e1',
    'fa-checkbox-border-color': '#818c9d',
    'fa-border-dark-color': '#d5dae3',
    'fa-border-darker-color': '#b8c0ce',
    'separator-border': '#e5e7eb',

    // 阴影
    'fa-box-shadow':
      '0 2px 8px rgba(15, 23, 42, 0.04), ' +
      '0 8px 24px rgba(15, 23, 42, 0.06)',

    'fa-box-shadow-b':
      '0 4px 12px rgba(15, 23, 42, 0.08)',
  },

  dark: {
    // 品牌色
    'primary-dark': '#1e40af',
    'primary-hover': '#3b82f6',

    // 基础背景
    'fa-bg-color': '#13131c',
    'fa-bg-color1': '#181922',
    'fa-bg-color2': '#1d1e28',

    // 交互背景
    'fa-bg-selected': '#1c2e52',
    'fa-bg-color-hover': '#1b1e29',
    'fa-bg-color-highlight': '#2563eb',
    'fa-bg-color-highlight-hover': '#3b82f6',
    'fa-hover-bg': '#1b1e29',

    // 灰色层级
    'fa-bg-grey': '#0f1017',
    'fa-bg-grey2': '#171821',
    'fa-bg-grey3': '#22242f',
    'fa-bg-grey-darker': '#292b36',

    // 布局背景
    'fa-bg-menu': '#16254d',
    'fa-bg-layout': '#0f1017',
    'fa-bg-header': '#0c0d14',
    'fa-bg-sidebar': '#101119',
    'fa-bg-tabs': 'var(--fa-bg-color)',
    'fa-bg-list-controls': 'var(--fa-bg-color1)',
    'fa-bg-elevated': '#191a23',

    // 表格背景
    'fa-bg-table-header': '#1e202a',
    'fa-bg-table-row': 'var(--fa-bg-color)',
    'fa-bg-table-hover': '#1b1e29',

    // 文字颜色
    'fa-text-color': '#e0e2e9',
    'fa-text-color2': '#b5b9c9',
    'fa-text-color-hover': '#f1f3f9',
    'fa-text-color-highlight': '#ffffff',
    'fa-text-color-selected': '#b5ccff',
    'fa-text-color-light100': '#858b9d',
    'fa-text-color-disable': '#5b6070',
    'fa-subtitle-color': '#a0a5b3',
    'fa-text-placeholder-color': '#858995',
    'fa-table-empty-text-color': '#626674',

    // 语义颜色
    'fa-color-success': '#79bba0',
    'fa-color-warning': '#e5b65b',
    'fa-color-error': '#f08080',
    'fa-color-info': '#60a5fa',
    'fa-color-info-emphasis': '#83adf2',

    // 边框
    'fa-border-color': '#2c2e38',
    'fa-input-border-color': '#41444f',
    'fa-checkbox-border-color': '#41444f',
    'fa-border-dark-color': '#363946',
    'fa-border-darker-color': '#484c5b',
    'separator-border': '#2c2e38',

    // 阴影：暗色模式同样使用黑色阴影
    'fa-box-shadow':
      '0 2px 8px rgba(0, 0, 0, 0.24), ' +
      '0 8px 24px rgba(0, 0, 0, 0.32)',

    'fa-box-shadow-b': '0 4px 12px rgba(0, 0, 0, 0.35)',
  },
}

export interface ThemeLayoutProps extends Fa.BaseChildProps {
  colorPrimary?: string;
  initThemeDark?: boolean;
  overrideColorPrimary?: string;
  overrideThemeDark?: boolean;
}

/**
 * @author xu.pengfei
 * @date 2022/9/21
 */
export default function ThemeLayout({ children, colorPrimary, initThemeDark, overrideColorPrimary, overrideThemeDark }: ThemeLayoutProps) {
  const defaultColor = colorPrimary ?? DEFAULT_PRIMARY_COLOR;
  const [legacyColor] = useLocalStorageState<string>('colorPrimary');
  const initialColor = legacyColor && legacyColor.toLowerCase() !== LEGACY_PRIMARY_COLOR ? legacyColor : undefined;
  const [colorPrimaryInner, setColorPrimaryInner] = useLocalStorageState<string>('fa-color-primary', { defaultValue: initialColor });
  const [themeDark, setThemeDark] = useLocalStorageState<boolean>('themeDark', { defaultValue: document.body.getAttribute('data-theme') === 'dark' || initThemeDark });
  const effectiveDark = overrideThemeDark ?? themeDark ?? false;
  const defaultThemeColor = effectiveDark && defaultColor.toLowerCase() === DEFAULT_PRIMARY_COLOR ? DARK_PRIMARY_COLOR : defaultColor;
  const userColor = colorPrimaryInner?.toLowerCase() === DEFAULT_PRIMARY_COLOR ? undefined : colorPrimaryInner;
  const effectiveColor = overrideColorPrimary ?? userColor ?? defaultThemeColor;


  useEffect(() => {
    const rootDom = document.getElementsByTagName('html')[0].style;
    rootDom.setProperty('--primary-color', effectiveColor);
    rootDom.setProperty('--fa-primary-selection-bg', effectiveColor === defaultThemeColor
      ? 'var(--fa-bg-selected)'
      : `color-mix(in srgb, var(--primary-color) ${effectiveDark ? 30 : 8}%, var(--fa-bg-color))`);

    // calculate primary color variants - use chroma-js
    const colorPrimary = chroma(effectiveColor);
    const useDarkSolidPalette = effectiveDark && effectiveColor.toLowerCase() === DARK_PRIMARY_COLOR;
    const solidColor = useDarkSolidPalette ? DEFAULT_PRIMARY_COLOR : effectiveColor;
    rootDom.setProperty('--fa-primary-solid-bg', solidColor);
    rootDom.setProperty('--fa-primary-solid-hover-bg', useDarkSolidPalette ? ThemeConfig.light['primary-dark'] : '');
    rootDom.setProperty('--fa-primary-solid-active-bg', useDarkSolidPalette ? '#1e3a8a' : '');
    rootDom.setProperty('--fa-on-primary-color', chroma.contrast(solidColor, 'white') >= 4.5 ? '#fff' : '#000');
    if (effectiveDark) {
      rootDom.setProperty('--primary-color-dark100', colorPrimary.brighten(0.5).hex());
      rootDom.setProperty('--primary-color-dark200', colorPrimary.brighten(1.0).hex());
      rootDom.setProperty('--primary-color-dark300', colorPrimary.brighten(1.5).hex());
      rootDom.setProperty('--primary-color-dark400', colorPrimary.brighten(2.0).hex());
      rootDom.setProperty('--primary-color-dark500', colorPrimary.brighten(2.5).hex());
      rootDom.setProperty('--primary-color-dark600', colorPrimary.brighten(3).hex());

      rootDom.setProperty('--primary-color-light100', colorPrimary.darken(0.5).hex());
      rootDom.setProperty('--primary-color-light200', colorPrimary.darken(1.0).hex());
      rootDom.setProperty('--primary-color-light300', colorPrimary.darken(1.5).hex());
      rootDom.setProperty('--primary-color-light400', colorPrimary.darken(2.0).hex());
      rootDom.setProperty('--primary-color-light500', colorPrimary.darken(2.5).hex());
      rootDom.setProperty('--primary-color-light600', colorPrimary.darken(3).hex());
    } else {
      rootDom.setProperty('--primary-color-dark100', colorPrimary.darken(0.5).hex());
      rootDom.setProperty('--primary-color-dark200', colorPrimary.darken(1.0).hex());
      rootDom.setProperty('--primary-color-dark300', colorPrimary.darken(1.5).hex());
      rootDom.setProperty('--primary-color-dark400', colorPrimary.darken(2.0).hex());
      rootDom.setProperty('--primary-color-dark500', colorPrimary.darken(2.5).hex());
      rootDom.setProperty('--primary-color-dark600', colorPrimary.darken(3).hex());

      rootDom.setProperty('--primary-color-light100', colorPrimary.brighten(0.5).hex());
      rootDom.setProperty('--primary-color-light200', colorPrimary.brighten(1.0).hex());
      rootDom.setProperty('--primary-color-light300', colorPrimary.brighten(1.5).hex());
      rootDom.setProperty('--primary-color-light400', colorPrimary.brighten(2.0).hex());
      rootDom.setProperty('--primary-color-light500', colorPrimary.brighten(2.5).hex());
      rootDom.setProperty('--primary-color-light600', colorPrimary.brighten(3).hex());
    }

    changeTheme(effectiveDark);
  }, [effectiveColor, effectiveDark]);

  function changeTheme(dark: boolean|undefined) {
    const themeData:any = dark ? 'dark' : 'light';
    const htmlDom = document.getElementsByTagName('html')[0]
    document.body.setAttribute('data-theme', themeData); // 设置tailwindcss主题
    htmlDom.setAttribute('data-theme', themeData); // 设置tailwindcss主题

    const rootDom = document.getElementsByTagName('html')[0].style;

    //console.log('themeData', themeData)
    each(ThemeConfig.light, (_v, k) => {
      // @ts-ignore
      rootDom.setProperty(`--${k}`, ThemeConfig[themeData][k]);
    })
  }

  const contextValue: ThemeLayoutContextProps = {
    colorPrimary: effectiveColor,
    setColorPrimary: (v) => setColorPrimaryInner(v),
    themeDark: effectiveDark,
    setThemeDark: (dark: boolean) => {
      setThemeDark(dark);
      changeTheme(dark);
    },
  };

  return <ThemeLayoutContext.Provider value={contextValue}>{children}</ThemeLayoutContext.Provider>;
}
