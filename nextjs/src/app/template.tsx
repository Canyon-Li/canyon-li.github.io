'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { tokenEase, tokenNumber, tokenSeconds } from '@/lib/anim';

/**
 * 全站页面切换过渡（docs/animation-proposal.md 建议二 · P1）
 *
 * template.tsx 在每次导航时重新挂载，天然触发入场动画：新页面的 <main> 内容
 * 「上移 + 微缩放 + 淡入」（--dur-page，缓动 --ease-out-soft 的 expo 型出场），
 * 页头、公告条、页脚保持稳定。微缩放（--scale-page .995）给转场一点「镜头推近」
 * 的错觉，但小到不产生布局晃动。
 * 该模式 enter-only——退出动画在 template 方案里本就不可用，对内容站反而利落。
 *
 * reduced-motion：useReducedMotion 为真时 initial 直接是终态，等于无动画；
 * CSS 里另有 .page-enter 的 !important 兜底（覆盖 JS 启动瞬间）。
 */
export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const duration = tokenSeconds('--dur-page', 0.38);
  const shift = tokenNumber('--shift-page', 14);
  const scale = tokenNumber('--scale-page', 0.995);

  return (
    <motion.div
      className="page-enter"
      initial={reduced ? false : { opacity: 0, y: shift, scale }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduced ? 0 : duration, ease: tokenEase('--ease-out-soft') }}
    >
      {children}
    </motion.div>
  );
}
