'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { clamp, hasFinePointer, prefersReducedMotion, tokenNumber, tokenSeconds } from '@/lib/anim';

/**
 * 客户端效果：
 * 1. 滚动入场（.reveal → .in），用 MutationObserver 兼顾筛选后新挂载的卡片
 * 2. 回到顶部按钮（滚过一屏才出现）
 * 3. 滚动驱动的装饰：视差（[data-parallax]）+ 时间线生长（.timeline），单监听 + rAF（建议六）
 * 4. 公告条跑马灯开关（彩蛋三：窄屏且文字溢出才挂 .is-marquee）
 * 5. 指针辉光（余烬光斑跟随指针，rAF + 短线性插值；触摸 / reduced-motion 不挂载）
 * 以及 CountUp 统计数字组件（建议五）。
 * JS 驱动的部分全部自带 prefers-reduced-motion 检查（统一规范 2）。
 */
export function ClientFx() {
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nodes = () => Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.in)'));

    // 不支持 IntersectionObserver 时直接全部显示，不做降级动画
    if (typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll<HTMLElement>('.reveal').forEach((node) => node.classList.add('in'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    );

    const scan = () => nodes().forEach((node) => observer.observe(node));
    scan();

    // 筛选、切换视图后会有新的 .reveal 节点，需要重新登记
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [pathname]);

  // ---------- 建议六：滚动视差 + 时间线生长 ----------
  // 单个 scroll 监听（passive）+ rAF 节流，一帧内统一更新，只写 transform / CSS 变量。
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    const timeline = document.querySelector<HTMLElement>('.timeline');
    const items = timeline ? Array.from(timeline.querySelectorAll<HTMLElement>('li')) : [];
    if (!parallaxEls.length && !timeline) return;

    const parallaxMax = tokenNumber('--parallax-max', 24);
    const offsets = new Map<HTMLElement, number>(); // 上一帧位移，用于把 rect 还原到「未位移」的位置

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;

      for (const el of parallaxEls) {
        const speed = Number(el.dataset.parallax) || 0;
        if (!speed) continue;
        const previous = offsets.get(el) ?? 0;
        const rect = el.getBoundingClientRect();
        // 减去上一帧位移，得到元素在文档流里的真实中心，避免 transform 反馈自身
        const center = rect.top + rect.height / 2 - previous;
        const rel = clamp((center - vh / 2) / vh, -1, 1);
        const offset = rel * speed * parallaxMax;
        offsets.set(el, offset);
        el.style.transform = `translateY(${offset.toFixed(1)}px)`;
      }

      if (timeline) {
        timeline.classList.add('tl-live');
        const rect = timeline.getBoundingClientRect();
        // 视口上 70% 处是「走到」的位置：竖线随滚动向下生长，条目依次点亮
        const progress = clamp((vh * 0.7 - rect.top) / rect.height, 0, 1);
        timeline.style.setProperty('--tl-progress', progress.toFixed(4));
        const lineEnd = rect.top + rect.height * progress;
        for (const li of items) {
          li.classList.toggle('passed', li.getBoundingClientRect().top + 8 < lineEnd);
        }
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
      // 卸载时清掉写入的样式，避免路由切换后残留
      for (const el of parallaxEls) {
        el.style.transform = '';
        offsets.delete(el);
      }
      if (timeline) {
        timeline.classList.remove('tl-live');
        timeline.style.removeProperty('--tl-progress');
        for (const li of items) li.classList.remove('passed');
      }
    };
  }, [pathname]);

  // ---------- 彩蛋三：公告条跑马灯 ----------
  // 窄屏且文字单行放不下时才挂 .is-marquee；宽屏 / reduced-motion 保持原样。
  useEffect(() => {
    const announce = document.querySelector<HTMLElement>('.announce');
    const clip = announce?.querySelector<HTMLElement>('.announce-clip');
    const text = announce?.querySelector<HTMLElement>('.announce-text');
    if (!announce || !clip || !text || prefersReducedMotion()) return;

    const check = () => {
      // 临时按单行测自然宽度，测完撤掉，不影响正常布局
      clip.classList.add('nowrap-measure');
      const natural = text.scrollWidth;
      clip.classList.remove('nowrap-measure');
      const cs = window.getComputedStyle(announce);
      const gap = Number.parseFloat(cs.gap) || 0;
      const pulse = announce.querySelector<HTMLElement>('.pulse');
      const link = announce.querySelector<HTMLElement>('a');
      // clientWidth 含内边距，要减掉；可用宽 = 容器内容宽 - 圆点 - 链接 - 两道 flex 间距
      const avail =
        announce.clientWidth - (Number.parseFloat(cs.paddingLeft) || 0) - (Number.parseFloat(cs.paddingRight) || 0);
      const reserved = (pulse?.offsetWidth ?? 0) + (link?.offsetWidth ?? 0) + gap * 2;
      announce.classList.toggle('is-marquee', natural > avail - reserved);
    };

    let raf = 0;
    const onResize = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };

    check();
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
      announce.classList.remove('is-marquee');
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ---------- 指针辉光（余烬主题层） ----------
  // 光斑 fixed 垫在内容之上（低透明度、pointer-events:none），跟随指针做短线性插值
  // （--dur-glow 越短跟得越紧）。首动之前 opacity 0，避免页面加载时光斑停在左上角。
  useEffect(() => {
    const el = glowRef.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return;

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let shown = false;
    let raf = 0;
    // 插值系数由 --dur-glow 折算：90ms ≈ 每帧(16.7ms)追回约 17%
    const factor = clamp(1 - tokenNumber('--dur-glow', 90) / 550, 0.06, 0.4);

    const tick = () => {
      x += (targetX - x) * factor;
      y += (targetY - y) * factor;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - x) > 0.5 || Math.abs(targetY - y) > 0.5) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!shown) {
        shown = true;
        x = targetX;
        y = targetY;
        el.style.opacity = '';
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    el.style.opacity = '0';
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      {/* 指针辉光：纯装饰（aria-hidden 由 CSS 层的 pointer-events:none + 空内容保证不可交互） */}
      <div ref={glowRef} className="cursor-glow" aria-hidden="true" />
      <button
        className={`to-top${showTop ? ' show' : ''}`}
        type="button"
        aria-label="回到顶部"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <Icon name="up" size="xs" />
      </button>
    </>
  );
}

/**
 * 统计数字滚动（docs/animation-proposal.md 建议五 · P3）。
 * SSR 直接渲染终值（无 JS / reduced-motion 时就是终态，不用等脚本）；
 * 滚入视口那一刻（触发一次即取消）从 0 用 rAF 数到目标值，easeOutQuart，
 * 数完挂 .count-done 播一个 scale 1.02→1 的收尾（CSS 动画，全局兜底已覆盖）。
 * 渲染为 .n 块元素本身，避免在 .stat .n 里插 span 撞上单位后缀的样式。
 */
export function CountUp({ value, className = '' }: { value: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = Number(value);
    if (!Number.isFinite(target) || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      return;
    }

    let raf = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();

        const duration = tokenSeconds('--dur-count', 0.8) * 1000;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart：前快后慢，符合「数数」的直觉
          el.textContent = String(Math.round(eased * target));
          if (t < 1) {
            raf = requestAnimationFrame(tick);
          } else {
            el.classList.add('count-done');
          }
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <div ref={ref} className={className}>
      {value}
    </div>
  );
}
