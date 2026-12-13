'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';

/**
 * 主题切换（余烬 ⇄ 黎明）。
 * 首帧主题由 layout.tsx 的水合前内联脚本定好（localStorage → 系统偏好），
 * 这里只负责手动翻转：写 <html data-theme>、持久化、同步 <meta name="theme-color">
 * （viewport.themeColor 只按 media 出两档，手动切换盖过系统偏好时要跟着改）。
 * SSR 不渲染图标形态（水合前不知道主题），用 CSS 按当前主题各显示一个图标，
 * 避免水合闪错图标；按钮本体始终渲染，键盘与读屏语义完整。
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (document.documentElement.dataset.theme === 'dark') setTheme('dark');
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* 隐私模式下 localStorage 可能不可用，只切本页不持久化 */
    }
    // 同步 browser chrome 颜色（顶栏 / 状态栏的着色）
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        meta.content = next === 'dark' ? '#16120E' : '#FBF8F3';
      });
  };

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
    >
      {/* 两个图标都在 DOM 里，CSS 按主题显示对应的一个；aria-hidden 因为按钮有 aria-label */}
      <Icon name="sun" size="xs" className="ico-sun" />
      <Icon name="moon" size="xs" className="ico-moon" />
    </button>
  );
}
