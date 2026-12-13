import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DrinkBuddy } from '@/components/DrinkBuddy';
import { Icon } from '@/components/Icon';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Toc } from '@/components/Toc';
import { Breadcrumb, Callout, PostList, PostNav, Prose, SectionHead, Tag } from '@/components/ui';
import { formatDate, getPost, getPostNeighbors, getPosts, getPostsByTag } from '@/lib/content';

export async function generateStaticParams() {
  return (await getPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: '文章未找到' };

  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/posts/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.summary,
      url: `/posts/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      tags: post.tags,
    },
  };
}

export default async function PostDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const { prev, next } = await getPostNeighbors(post.slug);
  const primaryTag = post.tags[0];
  const related = primaryTag
    ? (await getPostsByTag(primaryTag))
        .filter((item) => item.slug !== post.slug)
        .slice(0, 3)
    : [];

  return (
    <>
      {/* 彩蛋二：顶部阅读进度条（fixed 细线，不占布局，reduced-motion 下不启用） */}
      <ReadingProgress />

      {/* 彩蛋四：喝水小人 —— 水位随阅读进度下降，读到底触发「喝完」小彩蛋 */}
      <DrinkBuddy />

      {/* 一页纸居中 + 目录住右留白：外壳 .post-shell 三列，正文在 2 列（680 居中），
          目录 sticky 在 3 列留白里；≤1100px 视口目录收起、纸保持居中；纸外区块仍走 .wrap 1080px */}
      <div className="post-shell">
        <div className="post-main">
          <div className="post-head">
          <Breadcrumb items={[{ href: '/', label: '首页' }, { href: '/posts', label: '文章' }, { label: post.title }]} />

          <div className="flex gap-2 wrap-gap mt-6">
            {post.tags.map((tag) => (
              <Link key={tag} href={`/tags/${encodeURIComponent(tag)}`}>
                <Tag>{tag}</Tag>
              </Link>
            ))}
          </div>

          <h1 className="display mt-4">{post.title}</h1>

          <p className="post-meta mt-5">
            <span className="num">{formatDate(post.date)}</span>
            <span className="dot-sep">·</span>
            <span>约 {post.readingMinutes} 分钟读完</span>
            {post.series ? (
              <>
                <span className="dot-sep">·</span>
                <span>系列「{post.series}」</span>
              </>
            ) : null}
            {post.updated ? (
              <>
                <span className="dot-sep">·</span>
                <span>修订于 {formatDate(post.updated)}</span>
              </>
            ) : null}
          </p>

          <p className="lede">{post.summary}</p>
        </div>

          <div className="post-body">
            <Prose html={post.html} />
          </div>
        </div>

        <aside className="post-toc sticky-side">
          <Toc items={post.toc} />
        </aside>
      </div>

      {related.length ? (
        <section className="section">
          <div className="wrap">
            <SectionHead eyebrow="相关" title={`同为「${primaryTag}」的文章`} />
            <PostList posts={related} />
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="wrap">
          <PostNav prev={prev} next={next} />
          <div className="center mt-7">
            <Link className="btn" href="/posts">
              ← 回到全部文章
            </Link>
          </div>
          <Callout tone="line" icon="info" className="mt-7">
            这篇文章对你有用的话，欢迎转发；注明出处即可，不用先问我。
          </Callout>

          {/* 便签从侧栏迁来（侧栏随双栏骨架一起撤掉）；限宽与读文列对齐，避免拉满 1080px 变横幅 */}
          <div className="note mt-5" style={{ maxWidth: 'var(--maxw-reading)' }}>
            <Icon name="star" size="xs" style={{ position: 'absolute', left: -8, top: -10 }} />
            文章没有评论。想说什么，写封信给我。
          </div>
        </div>
      </section>
    </>
  );
}
