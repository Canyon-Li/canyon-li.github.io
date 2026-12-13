/**
 * 对比度计算：node scripts/contrast.mjs [候选色…]
 *
 * 为什么单独有这个脚本：v1.2.1 发现规范里的对比度表是手算的，而手算的规则本身
 * 就写错了（把 14px 当「大字」），结果全站 707 处小字不达标。以后改颜色令牌，
 * 先用这个算一遍再写进文档，别凭感觉。
 *
 * 「余烬曙光」起 tokens.css 有两个主题块（:root 黎明 / [data-theme="dark"] 余烬），
 * 本脚本把两套各算各的：文字令牌对「该主题承载文字的所有底色」过 4.5:1，
 * 渐变文字色停（--ember-*，只给大号渐变字用）放宽到大字 AA 3:1。
 *
 * 无依赖。用法：
 *   node scripts/contrast.mjs                 # 复核两个主题的所有颜色令牌
 *   node scripts/contrast.mjs 726B62 6C655D   # 试算候选值（对两个主题的所有底色）
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TOKENS = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));

/** 每个主题「承载文字的底色」清单 —— 最暗/最亮的那几个决定小字能不能过 AA */
const BACKGROUNDS = {
  light: [
    ['--bg', '#FBF8F3'],
    ['--bg-alt', '#F5F0E8'],
    ['--surface', '#FFFFFF'],
    ['--wood-tint', '#F3E4D1'],
    ['--sage-tint', '#EAF0E7'],
    ['--code-bg', '#F5F0E8'],
  ],
  dark: [
    ['--bg', '#16120E'],
    ['--bg-alt', '#1E1812'],
    ['--surface', '#221B14'],
    ['--wood-tint', '#33271A'],
    ['--sage-tint', '#232A20'],
    ['--code-bg', '#1B1510'],
  ],
};

/** AA 门槛：正文 4.5:1；大字（≥24px，或 ≥18.66px 且加粗）与 UI 图形 3:1 */
const AA_TEXT = 4.5;
const AA_LARGE = 3;

/** 承载文字的令牌：必须对底色过 4.5:1，不过就是 bug */
const TEXT_TOKENS = [
  '--ink', '--ink-soft', '--muted', '--wood-dark', '--sage-text', '--danger',
  '--shiki-foreground',
];

/** 只给大号渐变文字用的色停：放宽到大字 AA（3:1），它们不进正文 */
const LARGE_TEXT_TOKENS = ['--ember-a', '--ember-b', '--ember-c'];

/** 仅装饰、禁止承载信息的令牌，不参与判定 */
const DECORATIVE = new Set(['--muted-2']);

const toRgb = (hex) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
};

const luminance = (hex) =>
  toRgb(hex)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const pad = (value, width) => String(value).padEnd(width);

/**
 * 把 tokens.css 按「主题块」切开：:root 是黎明，[data-theme="dark"] 是余烬。
 * 深色块没覆盖的令牌回落到 :root 的值（tokens 的继承语义）。
 * `--name: <引用 var(--x)>` 这类非色值令牌跳过（如 --grad-cta）。
 */
function readThemeTokens() {
  const css = readFileSync(TOKENS, 'utf8');
  const pick = (block) => {
    const found = new Map();
    for (const match of block.matchAll(/^\s*(--[a-z0-9-]+):\s*(#[0-9A-Fa-f]{3,8})\s*;/gm)) {
      found.set(match[1], match[2].toUpperCase());
    }
    return found;
  };

  const rootMatch = css.match(/:root\{([\s\S]*?)\n\}/);
  const darkMatch = css.match(/\[data-theme="dark"\]\{([\s\S]*?)\n\}/);
  if (!rootMatch || !darkMatch) {
    console.error('✗ 没能在 tokens.css 里找到 :root 或 [data-theme="dark"] 主题块');
    process.exit(1);
  }

  const light = pick(rootMatch[1]);
  const dark = new Map([...light, ...pick(darkMatch[1])]);
  return { light, dark };
}

const themes = readThemeTokens();
const candidates = process.argv.slice(2);

if (candidates.length) {
  console.log('候选值试算（对两个主题的所有底色；最差一列若 < 4.5 就不能用来写正文）\n');
  for (const theme of ['light', 'dark']) {
    console.log(`[${theme === 'light' ? '黎明 · 浅色' : '余烬 · 深色'}]`);
    for (const candidate of candidates) {
      const hex = candidate.startsWith('#') ? candidate : `#${candidate}`;
      if (!/^#([0-9A-F]{3}|[0-9A-F]{6})$/i.test(hex)) {
        console.log(`  ${candidate}  不是合法的 16 进制色值，跳过`);
        continue;
      }
      const values = BACKGROUNDS[theme].map(([, bg]) => contrast(hex, bg));
      const worst = Math.min(...values);
      const verdict = worst >= AA_TEXT ? '✓ 正文可用' : worst >= AA_LARGE ? '! 仅大字/图形' : '✗ 装饰以外都不行';
      console.log(`  ${pad(hex.toUpperCase(), 9)} ${values.map((v) => v.toFixed(2)).join('  ')}   最差 ${worst.toFixed(2)}  ${verdict}`);
    }
  }
  for (const theme of ['light', 'dark']) {
    console.log(`\n[${theme}] 背景顺序：${BACKGROUNDS[theme].map(([name]) => name).join('  ')}`);
  }
} else {
  let failing = 0;

  for (const theme of ['light', 'dark']) {
    const tokens = themes[theme];
    const backgrounds = BACKGROUNDS[theme];
    console.log(`\n=================================================================`);
    console.log(`主题：${theme === 'light' ? '黎明 · 浅色（:root）' : '余烬 · 深色（[data-theme="dark"]）'}`);
    console.log(`=================================================================\n`);
    console.log(`【文字令牌】必须过 4.5:1 —— 这些是正文与次要文字，不过就是缺陷\n`);
    console.log(`  ${pad('令牌', 22)}${pad('色值', 10)}${backgrounds.map(([name]) => pad(name, 11)).join('')}最差`);
    console.log(`  ${'-'.repeat(22 + 10 + backgrounds.length * 11 + 6)}`);

    for (const name of TEXT_TOKENS) {
      const hex = tokens.get(name);
      if (!hex) {
        console.log(`  ${pad(name, 22)}（tokens.css 里没有这个令牌，跳过）`);
        continue;
      }
      const values = backgrounds.map(([, bg]) => contrast(hex, bg));
      const worst = Math.min(...values);
      const decorative = DECORATIVE.has(name);
      const flag = decorative ? '·' : worst >= AA_TEXT ? '✓' : worst >= AA_LARGE ? '!' : '✗';
      if (!decorative && worst < AA_TEXT) failing++;
      console.log(
        `  ${pad(name, 22)}${pad(hex, 10)}${values.map((v) => pad(v.toFixed(2), 11)).join('')}${worst.toFixed(2)}  ${flag}`,
      );
    }

    console.log(`\n【渐变文字色停】只给大号 display 用，且只出现在页面底 --bg 上\n（.hl-grad 永远坐在 Hero/404 的 --bg 上，不进浅底卡片）—— 大字 AA 3:1\n`);
    const pageBg = backgrounds.filter(([name]) => name === '--bg' || name === '--bg-alt');
    for (const name of LARGE_TEXT_TOKENS) {
      const hex = tokens.get(name);
      if (!hex) continue;
      const values = pageBg.map(([, bg]) => contrast(hex, bg));
      const worst = Math.min(...values);
      const flag = worst >= AA_LARGE ? '✓' : '✗';
      if (worst < AA_LARGE) failing++;
      console.log(
        `  ${pad(name, 22)}${pad(hex, 10)}${values.map((v) => pad(v.toFixed(2), 11)).join('')}最差 ${worst.toFixed(2)}  ${flag}`,
      );
    }
  }

  console.log(
    failing
      ? `\n✗ ${failing} 处没过 AA（见上表 ✗ 行）`
      : `\n✓ 两个主题的所有文字令牌都过了对应门槛`,
  );
  process.exit(failing ? 1 : 0);
}
