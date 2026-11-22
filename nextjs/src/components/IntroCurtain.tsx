'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { tokenNumber, tokenSeconds, prefersReducedMotion } from '@/lib/anim';
import { site } from '@/lib/site';

/**
 * 开场揭幕「暖木开幕」（docs/animation-proposal.md 建议一 · P1）
 *
 * 三层暖色幕布盖住视口（底边错开露叠色）→ 站名逐字浮现 + 太阳描线盖章 →
 * 三层幕布错峰上滑揭开首页。每个浏览器会话只播一次（sessionStorage），
 * 点击任意位置立即收场，播完组件从 DOM 移除。
 *
 * 无障碍：
 * - reduced-motion 不播放（客户端直接卸载；SSR 标记 + 内联脚本先给 <html> 打上
 *   data-intro="skip"，配合 CSS 兜底，水合前也不可见）；
 * - 整块 aria-hidden，幕布内没有可聚焦元素，不拦截读屏。
 *
 * 与 Hero 逐词入场的衔接：揭幕开始时广播 INTRO_EXIT_EVENT，HeroIntro 听到后再入场。
 */

/** 供 HeroIntro 监听：幕布开始上滑 = 首页内容开始入场 */
export const INTRO_EXIT_EVENT = 'canyon:intro-exit';

/** 幕布层数（bg / bg-alt / wood），决定退出的错峰总数 */
const LAYERS = 3;

export function IntroCurtain() {
  const [gone, setGone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const exitingRef = useRef(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const at = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  /** 收场：解锁滚动、清掉 <html> 标记，并把组件从 DOM 移除（统一规范 3） */
  const finish = useCallback(() => {
    clearTimers();
    delete document.documentElement.dataset.intro;
    document.body.style.overflow = '';
    setGone(true);
  }, [clearTimers]);

  /** 开始揭幕：写会话标记、解锁滚动、广播给 Hero，再按错峰节奏排定移除时刻 */
  const startExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    try {
      sessionStorage.setItem('intro-played', '1');
    } catch {
      /* 隐私模式下 sessionStorage 可能不可用，跳过即可 */
    }
    document.body.style.overflow = '';
    window.dispatchEvent(new CustomEvent(INTRO_EXIT_EVENT));

    const exitDur = tokenSeconds('--dur-intro-exit', 0.36) * 1000;
    const layerStep = tokenSeconds('--dur-intro-layer', 0.12) * 1000;
    at(finish, exitDur + (LAYERS - 1) * layerStep);
  }, [at, finish]);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.intro = 'playing';

    let played = false;
    try {
      played = sessionStorage.getItem('intro-played') === '1';
    } catch {
      /* 同上 */
    }
    // reduced-motion 或本会话已播过：不播（正常路径由内联脚本先行拦截，这里是双保险）
    if (played || prefersReducedMotion() || exitingRef.current) {
      finish();
      return;
    }

    // 播放期间锁住页面滚动，幕布揭开即恢复
    document.body.style.overflow = 'hidden';

    const delay = tokenSeconds('--dur-intro-delay', 0.2) * 1000;
    const wordDur = tokenSeconds('--dur-word', 0.42) * 1000;
    const letterStep = tokenSeconds('--dur-intro-letter', 0.08) * 1000;
    const hold = tokenSeconds('--dur-intro-hold', 0.4) * 1000;
    const nameEnd = delay + (site.name.length - 1) * letterStep + wordDur;

    at(startExit, nameEnd + hold);

    return () => {
      clearTimers();
      document.body.style.overflow = '';
    };
  }, [at, clearTimers, finish, startExit]);

  if (gone) return null;

  // 站名逐字与太阳描线的时刻表（秒），幕布层滑出交给 CSS（.is-exit + transition）
  const delay = tokenSeconds('--dur-intro-delay', 0.2);
  const letterStep = tokenSeconds('--dur-intro-letter', 0.08);
  const wordDur = tokenSeconds('--dur-word', 0.42);
  const strokeDur = tokenSeconds('--dur-intro-stroke', 0.6);
  const shiftIntro = tokenNumber('--shift-intro', 24);

  return (
    <div className={`intro${exiting ? ' is-exit' : ''}`} aria-hidden="true" onClick={startExit}>
      {/* 三层幕布：底边各缩一档露出叠色；揭幕时木色先走、米灰次之、暖白收尾 */}
      <div className="intro-layer intro-layer-bg" />
      <div className="intro-layer intro-layer-alt" />
      <div className="intro-layer intro-layer-wood" />

      <div className="intro-name">
        {site.name.split('').map((letter, index) => (
          <motion.span
            key={`${letter}-${index}`}
            className="intro-letter"
            initial={{ opacity: 0, y: shiftIntro }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: delay + index * letterStep, duration: wordDur, ease: 'easeOut' }}
          >
            {letter}
          </motion.span>
        ))}

        {/* 太阳「手绘盖章」：与 Sprite 的 o-sun 同一几何，inline 是为了
            pathLength 归一化——<use> 无法对引 symbol 内的每段路径单独描线 */}
        <svg
          className="intro-sun"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        >
          <motion.circle
            cx="24"
            cy="24"
            r="8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: delay, duration: strokeDur, ease: 'easeOut' }}
          />
          <motion.path
            d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: delay, duration: strokeDur, ease: 'easeOut' }}
          />
        </svg>
      </div>
    </div>
  );
}
