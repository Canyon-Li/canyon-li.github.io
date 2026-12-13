import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import '@fontsource-variable/space-grotesk';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@/styles/tokens.css';
import '@/styles/components.css';
import './globals.css';
import { ClientFx } from '@/components/ClientFx';
import { IntroCurtain } from '@/components/IntroCurtain';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { Sprite } from '@/components/Sprite';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.author }],
  creator: site.author,
  keywords: [...site.tags],
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': '/rss.xml' },
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: site.title,
    title: site.title,
    description: site.description,
    url: '/',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: site.title }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // 双主题各给一档 browser-chrome 色；手动切换时 ThemeToggle 会同步改写 <meta name="theme-color">
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF8F3' },
    { media: '(prefers-color-scheme: dark)', color: '#16120E' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {/* 水合前先行定主题：localStorage 的手动选择优先，否则跟随系统。
            同步内联脚本在首帧渲染前写好 <html data-theme>，深色用户不会看到浅色闪一下。
            读取失败（隐私模式等）保持默认浅色，ThemeToggle 再接手。 */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}',
          }}
        />

        {/* 水合前先行判断：本会话已播过开场动画或用户偏好减少动效时，
            给 <html> 打上 data-intro="skip"，幕布由 CSS 立即隐藏，避免闪现 */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(sessionStorage.getItem("intro-played")==="1"||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="skip"}catch(e){}',
          }}
        />

        {/* 开场揭幕「余烬开幕」：每会话一次，播完自移除（docs/animation-proposal.md 建议一） */}
        <IntroCurtain />

        <a className="skip-link" href="#main">
          跳到主要内容
        </a>

        {/* 装饰图形精灵：同文档引用，避免跨文件 <use> 被拦截 */}
        <Sprite />

        {/* role="region" + 名字：公告条在 <header> 外面，不挂 landmark 的话
            读屏用户没法用「按地标跳转」找到它（axe 的 region 规则也会报）。
            announce-copy 是跑马灯的接缝副本（彩蛋三）：宽屏 display:none，
            窄屏且文字溢出时由 ClientFx 挂 .is-marquee 启用，aria-hidden 不进读屏。
            文案在 site.announce，改公告不用动这里 */}
        <div className="announce" role="region" aria-label="站点公告">
          <span className="pulse" aria-hidden="true" />
          <span className="announce-clip">
            <span className="announce-text">{site.announce.text}</span>
            <span className="announce-copy" aria-hidden="true">
              {site.announce.text}
            </span>
          </span>
          <Link href={site.announce.href}>{site.announce.link}</Link>
        </div>

        <SiteHeader />

        <main id="main">{children}</main>

        <SiteFooter />
        <ClientFx />
      </body>
    </html>
  );
}
