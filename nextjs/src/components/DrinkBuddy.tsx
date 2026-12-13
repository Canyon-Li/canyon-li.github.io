'use client';

import { useEffect, useRef, useState } from 'react';
import { clamp, prefersReducedMotion } from '@/lib/anim';

/**
 * 喝水小人（阅读彩蛋，原型评审稿的正式实现）：
 * 圆润简笔线条小人盘腿读书、举杯到嘴边；杯中水位随阅读进度下降，
 * 读到底（≥98.5%）触发「喝完」彩蛋——表情变开心 + 冒出一句
 * 「阅读和水都是生命之源」。
 *
 * - 与 ReadingProgress 同一套滚动算法（scrollY / (scrollHeight - innerHeight)），
 *   单监听 + rAF，只写 CSS 变量 --drink-level；
 * - reduced-motion / 无滚动空间：静态满杯，不挂监听；
 * - 纯装饰（aria-hidden、pointer-events:none），不承载任何信息。
 */
export function DrinkBuddy() {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      // 水位 = 1 - 进度：读得越多，喝得越空
      el.style.setProperty('--drink-level', (1 - progress).toFixed(4));
      setDone(progress >= 0.985);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={`drink-buddy${done ? ' is-done' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="drink-buddy-art">
        <defs>
          {/* 杯内水面：用杯形 clip 约束水块，高度由 --drink-level 驱动 */}
          <clipPath id="db-cup">
            <path d="M63.5 34.5 L74 34.5 L72 46 L65.5 46 Z" />
          </clipPath>
        </defs>

        {/* 身体与四肢：暖木色简笔线 */}
        <g className="db-body" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* 头 */}
          <circle cx="50" cy="32" r="13" />
          {/* 躯干（盘坐的上身） */}
          <path d="M38 76 C36 60 42 47 50 45 C58 47 64 60 62 76" />
          {/* 交叉的腿 */}
          <path d="M30 79 Q50 92 70 79" />
          <path d="M32 78 Q26 84 36 86" />
          <path d="M68 78 Q74 84 64 86" />
          {/* 举杯的手臂：肩 → 杯 */}
          <path d="M60 55 C67 53 70 48 68 42" />
          {/* 膝上翻开的书 */}
          <path d="M36 77 Q43 69 50 74 Q57 69 64 77" />
          <path d="M50 74 V78" />
        </g>

        {/* 杯与水：水色用灰绿，水位随滚动下降 */}
        <g className="db-cup" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M63.5 34.5 L74 34.5 L72 46 L65.5 46 Z" />
        </g>
        <g clipPath="url(#db-cup)">
          <rect
            className="db-water"
            x="63"
            y="34.5"
            width="12"
            height="11.5"
            fill="var(--sage)"
            opacity="0.9"
          />
        </g>

        {/* 表情：平时两个小圆眼 + 抿嘴；喝完换成弯弯眼 + 大笑 */}
        <g className="db-face" fill="currentColor">
          <circle className="db-eye" cx="45.5" cy="31" r="1.7" />
          <circle className="db-eye" cx="54.5" cy="31" r="1.7" />
        </g>
        <g className="db-face-happy" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M43.5 31.5 Q45.5 29.5 47.5 31.5" />
          <path d="M52.5 31.5 Q54.5 29.5 56.5 31.5" />
          <path d="M45 36.5 Q50 41 55 36.5" />
        </g>
        <path className="db-mouth" d="M48 36.5 Q50 38 52 36.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>

      {/* 喝完彩蛋：一句话冒出来 */}
      <span className="drink-buddy-say">阅读和水都是生命之源</span>
    </div>
  );
}
