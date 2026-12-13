/**
 * 装饰图形精灵：全站一次性内联，页面各处用 <Icon name="..." /> 引用。
 * 为什么不放外部 svg 文件：跨文件 <use> 在 file:// 与部分部署环境下会被拦截（设计规范 08 节）。
 */
export function Sprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      {/* 余烬渐变（描边用）：色停与 tokens.css 的 --grad-full 一致（页脚顶线同一段），
          供 .nf-arch 的 404 拱门轮廓经 CSS stroke:url() 引用 */}
      <defs>
        <linearGradient id="grad-ember" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D97706" />
          <stop offset="0.55" stopColor="#F0593A" />
          <stop offset="1" stopColor="#DB2777" />
        </linearGradient>
      </defs>
      <symbol id="o-sun" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <circle cx="24" cy="24" r="8" />
        <path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2" />
      </symbol>
      {/* arch 不自带 stroke：描边由宿主 <svg stroke="currentColor">（Icon.tsx）继承进来，
          404 页才能用 .nf-arch 覆写成渐变轮廓 */}
      <symbol id="o-arch" viewBox="0 0 48 48" fill="none" strokeWidth="1.3" strokeLinecap="round">
        <path d="M8 44V24a16 16 0 0 1 32 0v20" />
        <path d="M17 44V27a7 7 0 0 1 14 0v17" />
        <path d="M4 44h40" />
      </symbol>
      <symbol id="o-hills" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 34l11-15 8 10 9-13 12 18" />
        <path d="M4 40h40" />
      </symbol>
      <symbol id="o-branch" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M24 44V12" />
        <path d="M24 34c7-2 10-7 10-14-7 1-10 6-10 14z" />
        <path d="M24 26c-6-2-9-6-9-12 6 1 9 5 9 12z" />
      </symbol>
      <symbol id="o-wave" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M2 24q5.5-9 11 0t11 0 11 0 11 0" />
      </symbol>
      <symbol id="o-rings" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="24" cy="24" r="6" />
        <circle cx="24" cy="24" r="12" />
        <circle cx="24" cy="24" r="18" />
      </symbol>
      <symbol id="o-star" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M24 6v36M8.4 15l31.2 18M8.4 33l31.2-18" />
      </symbol>
      <symbol id="o-dots" viewBox="0 0 48 48" fill="currentColor">
        <circle cx="8" cy="8" r="2" /><circle cx="24" cy="8" r="2" /><circle cx="40" cy="8" r="2" />
        <circle cx="8" cy="24" r="2" /><circle cx="24" cy="24" r="2" /><circle cx="40" cy="24" r="2" />
        <circle cx="8" cy="40" r="2" /><circle cx="24" cy="40" r="2" /><circle cx="40" cy="40" r="2" />
      </symbol>
      <symbol id="o-sprout" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M24 44V22" />
        <path d="M24 30c-6 0-10-4-10-12 8 0 10 4 10 12z" />
        <path d="M24 30c6 0 10-4 10-12-8 0-10 4-10 12z" />
        <path d="M6 44h36" />
      </symbol>
      <symbol id="o-diamond" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M24 6l18 18-18 18L6 24z" />
        <path d="M24 17l7 7-7 7-7-7z" />
      </symbol>
      <symbol id="o-arrow" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 40C6 22 18 10 38 12" />
        <path d="M31 6l7 6-6 8" />
      </symbol>
      <symbol id="o-moon" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M31 7a18 18 0 1 0 0 34 14 14 0 0 1 0-34z" />
      </symbol>
      <symbol id="o-sign" viewBox="0 0 200 60" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 44C18 16 32 8 34 20c2 14-10 26-18 20-8-6 4-18 18-20 12-2 18 10 26 14 10 5 16-8 26-12 8-3 12 6 20 8 10 2 18-10 30-8 10 2 14 12 24 10 10-2 16-12 28-10" />
      </symbol>
      <symbol id="o-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="10" cy="10" r="8" />
        <path d="M6.5 10.4l2.4 2.4 4.6-5" />
      </symbol>
      <symbol id="o-info" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="10" cy="10" r="8" />
        <path d="M10 9v5M10 6.4v.2" />
      </symbol>
      <symbol id="o-spark" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M10 2v16M3 10h14M5 5l10 10M15 5L5 15" />
      </symbol>
      <symbol id="o-search" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="9" cy="9" r="6" />
        <path d="M13.5 13.5L18 18" />
      </symbol>
      <symbol id="o-up" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 16V4M4.5 9.5L10 4l5.5 5.5" />
      </symbol>
      <symbol id="o-arrow-r" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 6h17M13 1l5 5-5 5" />
      </symbol>
      {/* 社交图标（20 网格，与 check/info 同族）：语义与用途一一对应，
          替换早期「月亮=邮件、菱形=GitHub、波浪=RSS」的占位搭配 */}
      <symbol id="o-mail" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="16" height="12" rx="2" />
        <path d="M2.5 5.5L10 11.5L17.5 5.5" />
      </symbol>
      <symbol id="o-github" viewBox="0 0 16 16">
        {/* 官方 mark 轮廓（fill 版）：线条风格画不出可辨识的章鱼猫，这里尊重原形 */}
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"
        />
      </symbol>
      <symbol id="o-rss" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="4.6" cy="15.4" r="1.6" fill="currentColor" stroke="none" />
        <path d="M4 9.5a6.5 6.5 0 0 1 6.5 6.5" />
        <path d="M4 4.5A11.5 11.5 0 0 1 15.5 16" />
      </symbol>
    </svg>
  );
}
