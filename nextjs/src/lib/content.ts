import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { createHighlighter, type Highlighter } from 'shiki';
import { createCssVariablesTheme } from 'shiki/core';
import { COVER_FAMILIES, type Metric, type Post, type TocItem, type Work, type WorkCategory, type WorkStatus } from './types';

/**
 * 内容层（仅服务端）。类型与 formatDate 在 ./types，客户端组件请从那里取，
 * 否则 node:fs 会被打进浏览器包。
 */
export type { Metric, Post, TocItem, Work, WorkCategory, WorkStatus } from './types';
export { formatDate } from './types';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const marked = new Marked({ gfm: true });

/* ---------- 代码高亮（构建时 · 自建 CSS 变量主题） ----------
   shiki v4 不再内置 css-variables 主题，这里用官方 createCssVariablesTheme 现造一个：
   输出里不写死色值，token 颜色全部落到 --shiki-* 变量上（fg/bg 同样），
   双主题只是 tokens.css 里两套变量值，代码块自动跟随主题。
   createHighlighter 是异步的，所以在渲染前先 ensure；加载失败（理论上的构建环境
   问题）整体降级为纯文本代码块，不阻塞出站。 */

const CODE_THEME_NAME = 'ember-vars';
const CODE_THEME = createCssVariablesTheme({
  name: CODE_THEME_NAME,
  variablePrefix: '--shiki-',
  fontStyle: true,
});

const HIGHLIGHT_LANGS = [
  'typescript', 'tsx', 'javascript', 'jsx', 'json', 'bash', 'python',
  'css', 'html', 'markdown', 'yaml', 'toml', 'sql', 'diff',
] as const;

/** 常见别名归并到已加载语言；空串 = 无语言，直接走纯文本 */
const LANG_ALIASES: Record<string, string> = {
  ts: 'typescript', js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  sh: 'bash', shell: 'bash', zsh: 'bash', py: 'python',
  md: 'markdown', yml: 'yaml', html: 'html', xml: 'html',
  text: '', txt: '', plaintext: '', '': '',
};

let highlighterPromise: Promise<Highlighter | null> | null = null;

function ensureHighlighter(): Promise<Highlighter | null> {
  highlighterPromise ??= createHighlighter({
    themes: [CODE_THEME],
    langs: [...HIGHLIGHT_LANGS],
  }).catch((error: unknown) => {
    console.warn('[content] shiki 初始化失败，代码块降级为纯文本：', error);
    return null;
  });
  return highlighterPromise;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- Markdown 渲染 ---------- */

/** 生成锚点：保留中英文与数字，其余转连字符 */
function slugify(input: string): string {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

/** 目录文字要过 React 文本节点：marked 会把 `<` 转义成 `&lt;`，
    不解码的话目录里会原样出现「&lt;pre&gt;」。只解这五个足够覆盖标题里出现的字符 */
function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 给 h2/h3/h4 补 id，并同时产出目录（id 与目录必然一致） */
function addHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const seen = new Map<string, number>();

  const html2 = html.replace(/<h([234])>([\s\S]*?)<\/h\1>/g, (_match, depthRaw: string, inner: string) => {
    const depth = Number(depthRaw);
    const text = decodeEntities(inner.replace(/<[^>]+>/g, '')).trim();
    let id = slugify(text);
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;
    if (depth === 2 || depth === 3) toc.push({ id, text, depth: depth as 2 | 3 });
    return `<h${depth} id="${id}">${inner}</h${depth}>`;
  });

  return { html: html2, toc };
}

/**
 * 代码块在窄屏下会横向滚动。可滚动区域必须能用键盘到达（WCAG 2.1.1），
 * 否则键盘用户看不到被裁掉的那半截代码。给每个 <pre> 补 tabindex。
 * shiki 输出的 <pre class="shiki …"> 带属性，统一按「还没有 tabindex 的 <pre>」匹配。
 * 不做「只给真的溢出加」的优化：同一个代码块在桌面不溢出、在手机上溢出，
 * 而这是构建期产物，判断不了运行时宽度。
 */
function makeCodeBlocksFocusable(html: string): string {
  return html.replace(/<pre((?![^>]*tabindex)[^>]*)>/g, '<pre$1 tabindex="0">');
}

/**
 * GFM 任务清单的复选框默认是「无标签的表单控件」（axe 的 label 规则判 critical）。
 * 把 input 和紧随其后的条目文字一起包进 <label>，文字即成为复选框的可读名称。
 * 只包纯文本段，不贪婪匹配到整条 li：条目若再带行内标签或嵌套列表，
 * 第一个 </li> 可能属于嵌套项，吃进包裹会产生坏 HTML。
 */
function labelTaskListItems(html: string): string {
  return html.replace(/<li><input([^>]*)>([^<]*)/g, '<li><label><input$1>$2</label>');
}

/**
 * Markdown → HTML。async 只为等 shiki 就绪（codeToHtml 本身是同步的），
 * 高亮在 marked 的 code 渲染器里完成；语言未加载或加载失败时降级为纯文本 <pre>。
 */
async function renderMarkdown(md: string): Promise<{ html: string; toc: TocItem[] }> {
  const highlighter = await ensureHighlighter();

  const renderer = new Marked({
    gfm: true,
    renderer: {
      code({ text, lang }): string {
        const label = (lang ?? '').trim().split(/\s+/)[0];
        const resolved = LANG_ALIASES[label] ?? label;
        if (!highlighter || !resolved) {
          return `<pre tabindex="0"><code class="language-${label || 'plaintext'}">${escapeHtml(text)}</code></pre>`;
        }
        try {
          // shiki 输出自带 class="shiki …" 与配色内联样式；tabindex 在这里一并补上
          return highlighter
            .codeToHtml(text, { lang: resolved, theme: CODE_THEME_NAME })
            .replace(/^<pre/, '<pre tabindex="0"');
        } catch {
          return `<pre tabindex="0"><code class="language-${label}">${escapeHtml(text)}</code></pre>`;
        }
      },
    },
  });

  const raw = renderer.parse(md, { async: false }) as string;
  return addHeadingIds(labelTaskListItems(makeCodeBlocksFocusable(raw)));
}

/** 中文按 350 字/分钟、英文按 220 词/分钟估算 */
function readingMinutes(md: string): number {
  const cjk = (md.match(/[\u4e00-\u9fa5]/g) ?? []).length;
  const words = (md.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  return Math.max(1, Math.round(cjk / 350 + words / 220));
}

/* ---------- 读取内容 ---------- */

function listFiles(dir: string): string[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((file) => file.endsWith('.md') && !file.startsWith('_'));
}

function readEntry(dir: string, file: string) {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, dir, file), 'utf8');
  return matter(raw);
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item));
  if (typeof value === 'string' && value.trim()) return value.split(',').map((item) => item.trim());
  return [];
}

function asMetrics(value: unknown): Metric[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = (item ?? {}) as Record<string, unknown>;
    return { value: String(record.value ?? ''), label: String(record.label ?? '') };
  });
}

/**
 * YAML 会把 `date: 2026-09-08` 解析成 Date 对象（不是字符串）。
 * 如果直接 String() 它，拿到的是 "Tue Sep 08 2026 08:00:00 GMT+0800"——
 * 日期格式、排序、RSS 全都会歪。所以这里统一还原成 YYYY-MM-DD。
 * 用 UTC 取值：YAML 的纯日期按 UTC 零点解析，只有 UTC 取值才不受机器时区影响。
 */
function asDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const text = value ? String(value) : '';
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[0] : text;
}

/* ---------- 项目 ---------- */

/**
 * 取 `period`（如 `2026.10 – 至今`）开头的 `YYYY.MM` 作为排序键。
 * 取不到就退回年份，保证不会因为格式没写对而让顺序乱掉。
 */
function periodKey(work: Work): string {
  return work.period.match(/\d{4}\.\d{2}/)?.[0] ?? String(work.year);
}

let worksCache: Work[] | null = null;

export async function getWorks(): Promise<Work[]> {
  if (worksCache) return worksCache;

  const entries = await Promise.all(
    listFiles('works').map(async (file) => {
      const { data, content } = readEntry('works', file);
      const { html, toc } = await renderMarkdown(content);
      return {
        slug: String(data.slug ?? file.replace(/\.md$/, '')),
        title: String(data.title ?? ''),
        tagline: String(data.tagline ?? ''),
        role: String(data.role ?? ''),
        period: String(data.period ?? ''),
        status: (data.status ?? '活跃') as WorkStatus,
        stack: asStringArray(data.stack),
        category: (data.category ?? 'web') as WorkCategory,
        year: Number(data.year ?? 0),
        featured: Boolean(data.featured ?? false),
        platform: data.platform ? String(data.platform) : undefined,
        license: data.license ? String(data.license) : undefined,
        size: data.size ? String(data.size) : undefined,
        demo: data.demo ? String(data.demo) : undefined,
        repo: data.repo ? String(data.repo) : undefined,
        note: data.note ? String(data.note) : undefined,
        coverImage: data.coverImage ? String(data.coverImage) : undefined,
        metrics: asMetrics(data.metrics),
        relatedPosts: asStringArray(data.relatedPosts),
        html,
        toc,
      } satisfies Work;
    }),
  );

  worksCache = entries
    // 排序：年份新的在前；同年按 `period` 的起止年月倒序（新项目在前）；
    // 都相同才回落到标题。`period` 是自由文本（`2026.10 – 至今`），
    // 所以只取开头的 `YYYY.MM` 来比，避免「– 至今」这类后缀把顺序带偏。
    .sort(
      (a, b) =>
        b.year - a.year ||
        periodKey(b).localeCompare(periodKey(a)) ||
        a.title.localeCompare(b.title, 'zh'),
    )
    // 封面构图按**全量列表的稳定顺序**分配，不用 slug 哈希：
    // 哈希在 6 个家族里撞车是大概率事件（6 个项目全不撞只有约 1.5%，4 个也只有约 28%），
    // 而并排两张同构图的封面正是要修的问题。按序号轮转可以保证同屏不重复，
    // 且因为基于缓存的全量列表，同一个项目在任何页面上拿到的都是同一个家族。
    .map((work, index) => ({ ...work, cover: COVER_FAMILIES[index % COVER_FAMILIES.length] }));

  return worksCache;
}

export async function getWork(slug: string): Promise<Work | undefined> {
  return (await getWorks()).find((work) => work.slug === slug);
}

export async function getFeaturedWorks(limit = 3): Promise<Work[]> {
  const works = await getWorks();
  const featured = works.filter((work) => work.featured);
  return (featured.length ? featured : works).slice(0, limit);
}

export async function getWorkNeighbors(slug: string): Promise<{ prev?: Work; next?: Work }> {
  const list = await getWorks();
  const index = list.findIndex((work) => work.slug === slug);
  if (index < 0) return {};
  return { prev: list[index - 1], next: list[index + 1] };
}

/* ---------- 文章 ---------- */

let postsCache: Post[] | null = null;

export async function getPosts(options: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  if (!postsCache) {
    const entries = await Promise.all(
      listFiles('posts').map(async (file) => {
        const { data, content } = readEntry('posts', file);
        const { html, toc } = await renderMarkdown(content);
        return {
          slug: String(data.slug ?? file.replace(/\.md$/, '')),
          title: String(data.title ?? ''),
          date: asDate(data.date),
          summary: String(data.summary ?? ''),
          tags: asStringArray(data.tags),
          updated: data.updated ? asDate(data.updated) : undefined,
          cover: data.cover ? String(data.cover) : undefined,
          series: data.series ? String(data.series) : undefined,
          featured: Boolean(data.featured ?? false),
          draft: Boolean(data.draft ?? false),
          readingMinutes: readingMinutes(content),
          html,
          toc,
        } satisfies Post;
      }),
    );

    postsCache = entries.sort((a, b) => (a.date < b.date ? 1 : -1));
  }

  return options.includeDrafts ? postsCache : postsCache.filter((post) => !post.draft);
}

export async function getPost(slug: string, options: { includeDrafts?: boolean } = {}): Promise<Post | undefined> {
  return (await getPosts(options)).find((post) => post.slug === slug);
}

/** 首页文章区：现在直接取最新 N 篇（原「只收 featured、没有就整个收起」的逻辑已废） */
export async function getLatestPosts(limit = 3): Promise<Post[]> {
  return (await getPosts()).slice(0, limit);
}

export async function getPostNeighbors(slug: string): Promise<{ prev?: Post; next?: Post }> {
  const list = await getPosts();
  const index = list.findIndex((post) => post.slug === slug);
  if (index < 0) return {};
  return { prev: list[index - 1], next: list[index + 1] };
}

export async function getPostsByTag(tag: string): Promise<Post[]> {
  return (await getPosts()).filter((post) => post.tags.includes(tag));
}

/** 归档页用：按年份分组，新的在前 */
export async function getPostsByYear(): Promise<{ year: string; posts: Post[] }[]> {
  const groups = new Map<string, Post[]>();
  for (const post of await getPosts()) {
    const year = post.date.slice(0, 4) || '未知';
    const list = groups.get(year);
    if (list) list.push(post);
    else groups.set(year, [post]);
  }
  return [...groups.entries()]
    .map(([year, posts]) => ({ year, posts }))
    .sort((a, b) => b.year.localeCompare(a.year));
}

export async function getPostsBySlugs(slugs: string[]): Promise<Post[]> {
  const list = await getPosts();
  return slugs.map((slug) => list.find((post) => post.slug === slug)).filter((post): post is Post => Boolean(post));
}

export async function getAllTags(): Promise<{ tag: string; count: number }[]> {
  const counter = new Map<string, number>();
  for (const post of await getPosts()) {
    for (const tag of post.tags) counter.set(tag, (counter.get(tag) ?? 0) + 1);
  }
  return [...counter.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}
