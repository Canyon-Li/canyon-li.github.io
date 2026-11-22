'use client';

import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useTilt } from '@/components/useTilt';

/**
 * 项目卡片的 3D 倾斜容器（docs/animation-proposal.md 建议四）。
 * 服务端的 WorkCard 把卡片内容作为 children 传进来，<article> 本身由这里渲染，
 * 这样 useTilt 才能拿到真实 DOM。触摸设备与 reduced-motion 下 useTilt 不启用，
 * 类名与变量都不落 DOM，保留原有平面 hover。
 */
export function TiltCard({
  className = '',
  children,
  ...rest
}: { className?: string; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  useTilt(ref);
  return (
    <article ref={ref} className={className} {...rest}>
      {children}
    </article>
  );
}
