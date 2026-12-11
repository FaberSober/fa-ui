import React, { createContext, useEffect } from 'react';
import { Fa } from '@ui/types';
import { useLocalStorage } from "react-use";
import { each } from "lodash";
import chroma from 'chroma-js';


const DEFAULT_PRIMARY_COLOR = '#1890FF';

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
    'primary-color': '#2563eb',
    'primary-dark': '#1e40af',
    'primary-hover': '#3b82f6',

    // 基础背景
    'fa-bg-color': '#ffffff',
    'fa-bg-color1': '#f8fafc',
    'fa-bg-color2': '#f1f5f9',

    // 交互背景
    'fa-bg-selected': '#e8efff',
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
    'fa-bg-tabs': '#eef1f5',
    'fa-bg-list-controls': '#f5f7fa',
    'fa-bg-elevated': '#ffffff',

    // 表格背景
    'fa-bg-table-header': '#f0f3f7',
    'fa-bg-table-row': '#ffffff',
    'fa-bg-table-hover': '#f0f6ff',

    // 文字颜色
    'fa-text-color': '#1e293b',
    'fa-text-color2': '#475569',
    'fa-text-color-hover': '#0f172a',
    'fa-text-color-highlight': '#ffffff',
    'fa-text-color-selected': '#2563eb',
    'fa-text-color-light100': '#64748b',
    'fa-text-color-disable': '#94a3b8',
    'fa-subtitle-color': '#64748b',

    // 语义颜色
    'fa-color-success': '#16a34a',
    'fa-color-warning': '#d97706',
    'fa-color-error': '#dc2626',
    'fa-color-info': '#2563eb',

    // 边框
    'fa-border-color': '#e5e7eb',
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
    'primary-color': '#2563eb',
    'primary-dark': '#1e40af',
    'primary-hover': '#3b82f6',

    // 基础背景
    'fa-bg-color': '#101119',
    'fa-bg-color1': '#171821',
    'fa-bg-color2': '#1d1e28',

    // 交互背景
    'fa-bg-selected': '#16254d',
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
    'fa-bg-list-controls': 'color-mix(in srgb, var(--fa-bg-color) 97%, var(--fa-text-color))',
    'fa-bg-elevated': '#191a23',

    // 表格背景
    'fa-bg-table-header': '#1d1e28',
    'fa-bg-table-row': '#101119',
    'fa-bg-table-hover': '#1b1e29',

    // 文字颜色
    'fa-text-color': '#dde0ea',
    'fa-text-color2': '#b5b9c9',
    'fa-text-color-hover': '#f1f3f9',
    'fa-text-color-highlight': '#ffffff',
    'fa-text-color-selected': '#b5ccff',
    'fa-text-color-light100': '#858b9d',
    'fa-text-color-disable': '#5b6070',
    'fa-subtitle-color': '#a1a5b5',

    // 语义颜色
    'fa-color-success': '#4ade80',
    'fa-color-warning': '#fbbf24',
    'fa-color-error': '#e99a9a',
    'fa-color-info': '#60a5fa',

    // 边框
    'fa-border-color': '#292b36',
    'fa-border-dark-color': '#363946',
    'fa-border-darker-color': '#484c5b',
    'separator-border': '#292b36',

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
  const [colorPrimaryInner, setColorPrimaryInner] = useLocalStorage<string>('colorPrimary', colorPrimary || DEFAULT_PRIMARY_COLOR);
  const [themeDark, setThemeDark] = useLocalStorage<boolean>('themeDark', document.body.getAttribute('data-theme') === 'dark' || initThemeDark);
  const effectiveColor = overrideColorPrimary ?? colorPrimaryInner ?? DEFAULT_PRIMARY_COLOR;
  const effectiveDark = overrideThemeDark ?? themeDark ?? false;


  useEffect(() => {
    const rootDom = document.getElementsByTagName('html')[0].style;
    rootDom.setProperty('--primary-color', effectiveColor);

    // calculate primary color variants - use chroma-js
    const colorPrimary = chroma(effectiveColor);
    rootDom.setProperty('--fa-on-primary-color', chroma.contrast(colorPrimary, 'white') >= 4.5 ? '#fff' : '#000');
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
