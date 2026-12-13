'use client';

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { INTRO_EXIT_EVENT } from '@/components/IntroCurtain';
import { useMagnetic } from '@/components/useTilt';
import { tokenEase, tokenNumber, tokenSeconds } from '@/lib/anim';
import { site } from '@/lib/site';

/**
 * 首页 Hero 的入场编排（docs/animation-proposal.md 建议三 · P2）：
 * 大标题按词拆分逐个上浮淡入（中文按字、英文按词，.hl-grad 余烬高亮的跨度保持完整），
 * 标题完成后副标题、按钮、hero-meta 以 --dur-follow 的节奏梯次跟进。
 *
 * 与开场幕布（建议一）的衔接：幕布开始上滑时广播 INTRO_EXIT_EVENT，
 * 这里听到才开始入场；没有幕布的会话（已播过 / 站内跳回首页）延 150ms 自行入场。
 * reduced-motion 下全部元素直接显示终态（CSS 的 .fx-in 兜底覆盖水合前瞬间）。
 */

/** 标题拆词表：与原 h1 文案逐字对应；标点跟随前字，空格作分隔不参与动画 */
const TITLE_LINES: string[][] = [
  ['做', ' ', 'Agent', ' ', '的', '工', '程，'],
  ['也', '量', '它', '的', '边', '界', '。'],
];
/** 第二行里被 .hl 包住的高亮区间（保持背景高亮的跨度完整性） */
const HL_RANGE: [number, number] = [1, 5];

export function HeroIntro({ worksCount, postsCount }: { worksCount: number; postsCount: number }) {
  const reduced = useReducedMotion();
  const [go, setGo] = useState(false);
  const magnetRef = useRef<HTMLAnchorElement>(null);
  useMagnetic(magnetRef);

  useEffect(() => {
    if (reduced) {
      setGo(true);
      return;
    }
    // 幕布正在播放：等它的揭幕事件再入场
    if (document.documentElement.dataset.intro === 'playing') {
      const onExit = () => setGo(true);
      window.addEventListener(INTRO_EXIT_EVENT, onExit, { once: true });
      const fallback = window.setTimeout(onExit, 2600); // 幕布异常未发事件时的兜底
      return () => {
        window.removeEventListener(INTRO_EXIT_EVENT, onExit);
        window.clearTimeout(fallback);
      };
    }
    // 无幕布的会话：稍等一拍，让首屏先落定
    const timer = window.setTimeout(() => setGo(true), 150);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  // 时刻表（秒）：词间隔 --dur-stagger，标题完成后按 --dur-follow 梯次跟进。
  // 逐字用带回弹的 --ease-spring（大胆视觉系的「弹」），其余元素走 --ease-out-soft 的丝滑出场
  const wordDur = tokenSeconds('--dur-word', 0.48);
  const stagger = tokenSeconds('--dur-stagger', 0.04);
  const follow = tokenSeconds('--dur-follow', 0.08);
  const shiftWord = tokenNumber('--shift-word', 26);
  const spring = tokenEase('--ease-spring');
  const soft = tokenEase('--ease-out-soft');

  const flatWords = TITLE_LINES.flat().filter((word) => word.trim().length > 0);
  const wordsEnd = (flatWords.length - 1) * stagger + wordDur;
  /** 标题完成后第 k 个元素的延迟 */
  const followDelay = (k: number) => (reduced ? 0 : wordsEnd + k * follow);

  /** 标题里的一个字：spring 上浮；空格原样输出保持换行行为 */
  const char = (text: string, delay: number) => (
    <motion.span
      className="fx-in"
      initial={reduced ? false : { opacity: 0, y: shiftWord }}
      animate={go || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: shiftWord }}
      transition={{ delay: go || reduced ? delay : 0, duration: reduced ? 0 : wordDur, ease: spring }}
    >
      {text}
    </motion.span>
  );

  /** 标题后的块（lede / 按钮 / meta）：expo 型软出场 */
  const block = (k: number, children: ReactNode, className = '') => (
    <motion.div
      className={`fx-in${className ? ` ${className}` : ''}`}
      initial={reduced ? false : { opacity: 0, y: shiftWord * 0.6 }}
      animate={go || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: shiftWord * 0.6 }}
      transition={{ delay: go || reduced ? followDelay(k) : 0, duration: reduced ? 0 : wordDur, ease: soft }}
    >
      {children}
    </motion.div>
  );

  let wordIndex = -1;
  /** 包一层 wordIndex 推进的逐字入口 */
  const word = (text: string) => {
    if (!text.trim()) return text;
    wordIndex += 1;
    return char(text, wordIndex * stagger);
  };

  return (
    <>
      <motion.span
        className="eyebrow fx-in"
        initial={reduced ? false : { opacity: 0 }}
        animate={go || reduced ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: reduced ? 0 : wordDur }}
      >
        <span className="dot" />
        {site.job}
        {site.location ? ` · 现居${site.location.split(' · ')[0]}` : ''}
      </motion.span>

      <h1 className="display display-hero mt-5">
        {TITLE_LINES.map((line, li) => (
          <Fragment key={li}>
            {li > 0 ? <br /> : null}
            {li === 1 ? word(line[0]) : null}
            {li === 1 ? (
              <span className="hl-grad">
                {line.slice(HL_RANGE[0], HL_RANGE[1] + 1).map((text) => word(text))}
              </span>
            ) : null}
            {li === 1 ? word(line[line.length - 1]) : null}
            {li === 0 ? line.map((text) => word(text)) : null}
          </Fragment>
        ))}
      </h1>

      {block(
        1,
        <p className="lede">
          每个项目的页面里都写了为什么做、怎么取舍、结果如何，代码也都在 GitHub 上。
          文章写得慢，都是动手之后才落笔。
        </p>,
      )}

      {block(
        2,
        <div className="flex gap-3 wrap-gap">
          <Link ref={magnetRef} className="btn btn-solid" href="#works">
            看看作品
            <Icon name="arrow-r" size="xs" className="arw" style={{ width: 16, height: 10 }} />
          </Link>
          <Link className="btn" href="/posts">
            读读文章
          </Link>
          <Link className="btn btn-ghost" href="/about">
            关于我
          </Link>
        </div>,
        'mt-7',
      )}

      {block(
        3,
        <div className="hero-meta">
          <span className="item">
            <Icon name="sprout" size="xs" />
            <span className="body-sm">{worksCount} 个项目上线</span>
          </span>
          <span className="item">
            <Icon name="rings" size="xs" tone="sage" />
            <span className="body-sm">{postsCount} 篇文章</span>
          </span>
          <span className="item">
            <Icon name="moon" size="xs" />
            <span className="body-sm">全部开源</span>
          </span>
        </div>,
        'mt-7',
      )}
    </>
  );
}
