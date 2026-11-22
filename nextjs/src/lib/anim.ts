/**
 * 动效令牌解析（docs/animation-proposal.md 统一规范 1 / 2）
 *
 * JS 驱动的动效（motion、手写 hook）不允许硬编码时长与缓动：
 * 令牌仍以 tokens.css 为唯一来源，这里只做「CSS 值 → JS 值」的解析。
 * 全部函数在 SSR（静态导出）下返回兜底值，只在客户端拿到真实令牌。
 */

function rootStyle(): CSSStyleDeclaration | null {
  if (typeof window === 'undefined') return null;
  return window.getComputedStyle(document.documentElement);
}

/** "420ms" / "0.42s" → 秒（motion 的 duration 单位是秒） */
export function tokenSeconds(name: string, fallback = 0.3): number {
  const raw = rootStyle()?.getPropertyValue(name).trim();
  const value = Number.parseFloat(raw ?? '');
  if (!raw || Number.isNaN(value)) return fallback;
  return raw.endsWith('ms') ? value / 1000 : value;
}

/** "cubic-bezier(.22,.61,.36,1)" → motion 的 ease 数组；解析失败回退站内默认 --ease */
export function tokenEase(name: string): [number, number, number, number] {
  const raw = rootStyle()?.getPropertyValue(name).trim() ?? '';
  const match = raw.match(/([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
  if (!match) return [0.22, 0.61, 0.36, 1];
  return [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
}

/** "24px" / "5deg" / "40" → 数值（只取数字部分） */
export function tokenNumber(name: string, fallback = 0): number {
  const value = Number.parseFloat(rootStyle()?.getPropertyValue(name) ?? '');
  return Number.isNaN(value) ? fallback : value;
}

/** prefers-reduced-motion 检查：所有 JS 驱动的动效必须先过这一关（统一规范 2） */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** 触摸设备不启用倾斜 / 磁性等指针跟随效果（统一规范 2 · 建议四降级） */
export function hasFinePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
