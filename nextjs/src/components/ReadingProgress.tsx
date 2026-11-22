'use client';

import { useEffect, useRef } from 'react';
import { clamp, prefersReducedMotion } from '@/lib/anim';

/**
 * 阅读进度条（docs/animation-proposal.md 彩蛋二 · P3）：
 * 文章详情页顶部一条 2px 木色细线（.read-bar，fixed 不占布局），
 * scaleX 随页面滚动填充；passive scroll + rAF，只动 transform。
 * reduced-motion 下不启动，细线保持 scaleX(0)，等于不可见。
 */
export function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      el.style.transform = `scaleX(${progress.toFixed(4)})`;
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

  return <div ref={ref} className="read-bar" aria-hidden="true" />;
}
