# 全站动效方案建议

> 调研日期：2026-11-22 · 范围：全站 · 技术路线：引入 `motion`（ex-Framer Motion）+ 原生 JS hook
> 目标：有趣、有设计感、看起来更高级；所有动效尊重 `prefers-reduced-motion` 与既有 a11y 体系。

## 调研结论（为什么这么选）

- **开场动画**：Awwwards 获奖作品的共识是「短、品牌化、不硬等」——开场不是加载器，而是品牌时刻；总时长控制在 2 秒内，重复访问不重播。
- **页面切换**：Next.js App Router 没有内置路由动画，成熟方案两条：① `template.tsx` + Motion（模板在每次导航时重新挂载，天然触发入场动画）；② `next-view-transitions` 封装的原生 View Transitions API（同文档 API 已获 Chrome 111+ / Safari 18+ / Firefox 143+ 全浏览器支持，可作渐进增强）。推荐 ①：与其它动效同一套体系、可控性强。
- **动画库**：Motion（`motion/react`）对 React 19 是声明式原生支持，包体积小，负责开场编排、路由过渡、stagger 入场绰绰有余；GSAP 虽已全面免费但偏命令式、主打滚动叙事，个人博客不必引入。倾斜/视差/数字滚动用手写 hook（各 30–40 行）即可，**全站只加 `motion` 一个依赖**。
- **微交互**：2025–2026 的趋势是「让页面活着」——指针跟随的 3D 倾斜卡片、磁性按钮、滚动视差是作品集网站的标配高级感来源。

## 动画清单（6 个主项 + 3 个彩蛋候选）

实施优先级：**P1 = 建议一、二**（体感提升最大）→ **P2 = 建议三、四** → **P3 = 建议五、六 + 彩蛋**。

---

### 建议一 · 开场揭幕动画「暖木开幕」【必选 · P1】

用户第一次打开网站时，整个视口被三层暖色几何幕布覆盖：底层暖白（`--bg`）、中层米灰（`--bg-alt`）、上层木色（`--wood`），层与层边缘错开一点露出叠色。幕布落定约 200ms 后，中央逐字浮现站名「Canyon」（每字间隔 80ms，从下方 24px 上浮 + 淡入），字旁的小太阳 SVG 图标（复用现有 Sprite 里的 `sun`）同步做线条描摹——`stroke-dashoffset` 从满值画到 0，约 600ms，像手绘盖章。站名完整停顿 400ms 后，三层幕布以 120ms 的错峰节奏依次向上滑出视口（`translateY(-100%)`，缓动 `cubic-bezier(0.76, 0, 0.24, 1)`），底下的首页随最后一层幕布的边缘逐渐显露，并与 Hero 逐词入场（建议三）无缝衔接。**总时长 1.6–2.0 秒**，之后进入正常浏览。

- **触发与频率**：`sessionStorage` 键 `intro-played` 控制——每个会话只播一次，站内跳转、刷新同会话内不再播。
- **可跳过**：点击幕布任意位置立即收场（尊重等不及的访客）。
- **技术落点**：新建 `src/components/IntroCurtain.tsx` 客户端组件，挂在 `layout.tsx` 的 `<body>` 首位；编排用 Motion timeline（或纯 CSS keyframes + 少量 JS）。播放期间 `body` 设 `overflow:hidden`，结束后移除组件。
- **无障碍与降级**：`prefers-reduced-motion` 时组件直接不渲染；幕布 `aria-hidden`，不拦截读屏（HTML 主体正常存在，SEO 零影响）。

### 建议二 · 全站页面切换过渡【P1】

点击任意导航链接、卡片、面包屑跳转时，新页面的 `<main>` 内容以「上移 12px + 淡入」进入视野（320ms，缓动沿用站内 `--ease` 令牌），页头、公告条、页脚保持稳定不动——观感是内容在原地「翻页」而不是整页生硬替换，又因为只有主内容区在动，速度感很轻、不打断。从列表页进详情页、从标签页回文章列表时尤其明显：页面像有一层连续性。

- **技术落点**：新建 `src/app/template.tsx`，用 `motion/react` 的 `motion.div`（`initial={{opacity:0, y:12}}` → `animate={{opacity:1, y:0}}`）包裹 children。`template.tsx` 在每次路由切换时重新挂载，天然触发入场动画；该模式的已知取舍是**退出动画不可用**（enter-only），对内容站反而利落。
- **备选**：`next-view-transitions`（原生 View Transitions 封装，约 1KB）可后续叠加为渐进增强，不作为本期默认。
- **无障碍**：reduced-motion 下 `initial` 直接为终态，等于无动画。

### 建议三 · Hero 标题逐词入场【P2】

首页 Hero 的大标题「做 Agent 的工程，也量它的边界。」按词拆分为独立 span（保留 `.hl` 木色高亮的跨度完整性），在开场幕布揭开时（或无开场动画的会话里首次加载时）逐词依次入场：每个词从下方 20px 处上浮淡入，420ms、easeOut、词间隔 40ms；标题完成后，副标题段落、三个按钮、hero-meta 统计行再以 80ms 的节奏梯次跟进——整段入场约 1.2 秒，形成一条从标题到行动按钮的清晰阅读动线，这是「高级感」最直接的来源：内容像被排版好地端上来，而不是一次性糊在屏上。

- **技术落点**：`page.tsx` Hero 区改为客户端子组件（或用 Motion 的 `LazyMotion` 局部客户端化），variants 编排 stagger；标题拆词注意中文按字符、英文按单词切分。
- **无障碍**：reduced-motion 直接显示终态；拆词 span 不破坏语义（同一个 `h1` 内）。

### 建议四 · 卡片 3D 悬浮倾斜（悬浮放大）【P2】

鼠标悬停任意项目卡片（`.card.card-hover`，首页精选、作品列表、存档卡片通用）时，卡片不再只是平面变亮——它以中心为轴随指针位置轻微 3D 倾斜（最大 5°，容器 `perspective: 800px`），同时整体上浮 4px、投影加深一档，卡内的 CoverArt 封面放大到 1.04 形成内层景深，像一张被手指捏起来端详的卡片。指针移开时以带一点回弹的弹性缓动归位。倾斜量很小（刻意克制），所以效果是「精致」而不是「晃眼」。

- **技术落点**：手写 `useTilt` hook（约 40 行：`pointermove` 算 `rotateX/rotateY` 写入 CSS 变量，`rAF` 节流，`transition` 负责回弹），挂到 WorkCard / 列表卡片容器；无需额外依赖。
- **降级**：触摸设备（`hover: none`）与 reduced-motion 下完全不启用，保留现有平面 hover 效果。

### 建议五 · 统计数字滚动【P3】

首页数据带（「N 个项目上线 / N 篇文章 / 3 次合并到上游」）在滚入视口那一刻，三个数字同时从 0 快速数到目标值：800ms、easeOutQuart（前快后慢，符合「数数」的直觉），数字使用 mono 字体避免跳动，结束瞬间轻微 `scale 1.02→1` 收个尾。用户往下刷页面时,视口边缘忽然开始数数，是一个小而准的「网站活着」的信号。

- **技术落点**：`ClientFx.tsx` 里加一个 `IntersectionObserver`（触发一次即取消），rAF 驱动插值；约 30 行。
- **降级**：reduced-motion 或 IO 不可用时直接渲染终值。

### 建议六 · 滚动视差装饰 + 时间线生长【P3】

两处「顺手的深度」：① Hero 右侧的太阳、枝叶、圆点装饰图标和旋转印章，在页面滚动时以 0.3–0.8 的不同速率系数轻微上下位移（幅度 ≤24px，越远层的元素动得越慢），页面于是有了前后景层次，向上滚动时装饰物像在原地漂浮；② 首页「这几年做过的事」时间线的竖线随滚动进度向下「生长」（`scaleY` 或 SVG `stroke-dashoffset` 按滚动比例绘制），滚过的条目依次点亮，没到的还是灰的——历程被具象成一条正在走的路。

- **技术落点**：视差用单个 `scroll` 监听 + `rAF` 统一更新（passive），只写 `transform`；时间线绘制与现有 `.reveal` 体系共用 IntersectionObserver 思路。
- **性能**：全部 `transform`/`opacity` 合成层动画，不触发布局重排；reduced-motion 一律静止。

### 彩蛋候选（可选，每个 ≤ 半小时）

1. **磁性按钮**：首页主 CTA「看看作品」在指针靠近 40px 内被轻微「吸住」偏移（≤6px，弹性回位），一个小小的物理玩笑。
2. **阅读进度条**：文章详情页顶部一条 2px 木色进度条随滚动填充（全宽细线，不占布局）。
3. **公告条跑马灯**：窄屏下公告文字溢出时无缝循环滚动，宽屏保持现状。

---

## 统一规范（实施时必须遵守）

1. **令牌**：时长/缓动一律从 `tokens.css` 的 `--dur-*` / `--ease` 取值，不够用就在 tokens.css 里**新增令牌**而不是硬编码。
2. **无障碍**：所有 JS 驱动的动效必须自行检查 `matchMedia('(prefers-reduced-motion: reduce)')`（现有 CSS 全局兜底只覆盖 CSS 动画）；不改变 DOM 语义结构，不得影响 `npm run a11y` / `contrast` 检查结果。
3. **性能**：只动 `transform` / `opacity`；滚动监听 passive + rAF 节流；开场动画组件结束后从 DOM 移除。
4. **验收**：每个动效完成后 `npm run build && npm run verify && npm run typecheck` 全绿；用浏览器实测（含手机宽度和 reduced-motion 模拟）。

## 参考来源

- [Awwwards – Loading Animations Collection](https://www.awwwards.com/awwwards/collections/loading-page)（获奖开场动画范式：短、品牌化）
- [Next.js 官方 – View Transitions 指南](https://nextjs.org/docs/app/guides/view-transitions)
- [GitHub Discussion #42658 – App Router 路由动画](https://github.com/vercel/next.js/discussions/42658)（template.tsx 共识方案）
- [next-view-transitions](https://next-view-transitions.vercel.app)（原生 API 封装，备选）
- [Motion vs GSAP 官方对比](https://motion.dev/docs/gsap-vs-motion) · [GSAP vs Motion 第三方评析](https://www.hontran.dev/blog/gsap-vs-framer-motion)
- [Designerly – Microinteractions](https://designerly.com/microinteractions) · [Dolphinweb – The Rise of Micro-Interactions](https://www.dolphinweb.com.au/blogs/micro-interactions-in-ux-design)
- [caniuse – View Transitions (same-document)](https://caniuse.com/view-transitions)：Chrome 111+ / Safari 18+ / Firefox 143+
