'use client';

import { useEffect, type RefObject } from 'react';
import { hasFinePointer, prefersReducedMotion, tokenNumber } from '@/lib/anim';

/**
 * 指针跟随类动效的两个手写 hook（docs/animation-proposal.md 建议四 + 彩蛋一）。
 * 约定：JS 只写 CSS 变量（--rx/--ry/--ty、--mx/--my），transform 由 components.css
 * 第 18 节的组合规则负责；跟随用 --dur-tilt-follow 线性过渡，回位用 --ease-spring。
 *
 * 两个 hook 都在 reduced-motion 或触摸设备（hover:none）下完全不启用，
 * 此时不会挂任何类、写任何变量，元素保持原有平面 hover 行为（统一规范 2）。
 */

/** 挂上 card-tilt 类的开关：只有能力与偏好都允许时才动 DOM */
function pointerFxAllowed(): boolean {
  return typeof window !== 'undefined' && !prefersReducedMotion() && hasFinePointer();
}

/**
 * 卡片 3D 悬浮倾斜：以中心为轴随指针位置倾斜（最大 --tilt-max），
 * 进入时上浮 --tilt-lift、投影加深一档（CSS :hover 负责），封面放大形成景深。
 */
export function useTilt(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !pointerFxAllowed()) return;

    el.classList.add('card-tilt');

    const maxDeg = tokenNumber('--tilt-max', 5);
    const lift = `${tokenNumber('--tilt-lift', 4)}px`;
    let raf = 0;
    let nx = 0; // 指针相对中心的位置，-0.5 ~ 0.5
    let ny = 0;

    // rAF 节流：一帧最多读一次 rect、写一次变量（统一规范 3）
    const frame = () => {
      raf = 0;
      // 「指尖按下」手感：指针压住哪个角，哪个角向后沉
      el.style.setProperty('--rx', `${ny * 2 * maxDeg}deg`);
      el.style.setProperty('--ry', `${nx * 2 * maxDeg}deg`);
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      nx = (event.clientX - rect.left) / rect.width - 0.5;
      ny = (event.clientY - rect.top) / rect.height - 0.5;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onEnter = () => {
      el.classList.remove('is-settling');
      el.classList.add('is-live');
      el.style.setProperty('--ty', lift);
    };
    const onLeave = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      el.classList.remove('is-live');
      el.classList.add('is-settling'); // 回位交给 --ease-spring 的 transition
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--ty', '0px');
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
      el.classList.remove('card-tilt', 'is-live', 'is-settling');
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
      el.style.removeProperty('--ty');
    };
  }, [ref]);
}

/**
 * 磁性按钮：指针进入元素边缘外 --magnet-radius 范围内时被轻微「吸住」，
 * 位移上限 --magnet-shift，方向指向指针，靠近越近吸得越紧；离开范围弹性回位。
 */
export function useMagnetic(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !pointerFxAllowed()) return;

    const radius = tokenNumber('--magnet-radius', 40);
    const shift = tokenNumber('--magnet-shift', 6);
    el.classList.add('btn-magnet');
    let raf = 0;
    let mx = 0;
    let my = 0;
    let attracted = false;

    const frame = () => {
      raf = 0;
      el.style.setProperty('--mx', `${mx}px`);
      el.style.setProperty('--my', `${my}px`);
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      // 到矩形边缘的距离（在元素内部时为 0，即吸到最紧）
      const ox = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right);
      const oy = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom);
      const dist = Math.hypot(ox, oy);

      if (dist < radius) {
        const pull = (1 - dist / radius) * shift;
        const len = Math.hypot(dx, dy) || 1;
        mx = (dx / len) * pull;
        my = (dy / len) * pull;
        attracted = true;
        el.classList.remove('is-settling');
        el.classList.add('is-live');
        if (!raf) raf = requestAnimationFrame(frame);
      } else if (attracted) {
        attracted = false;
        mx = 0;
        my = 0;
        el.classList.remove('is-live');
        el.classList.add('is-settling');
        if (!raf) raf = requestAnimationFrame(frame);
      }
    };

    // 吸附发生在元素之外 40px，必须监听全局指针
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
      el.classList.remove('btn-magnet', 'is-live', 'is-settling');
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    };
  }, [ref]);
}
