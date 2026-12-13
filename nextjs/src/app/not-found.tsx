import Link from 'next/link';
import { Icon } from '@/components/Icon';

/** 404：大胆化处理——拱门母题 + 余烬渐变大字，情绪是「走错了但很欢迎」 */
export default function NotFound() {
  return (
    <div className="wrap center nf" style={{ paddingTop: 'var(--sp-9)', paddingBottom: 'var(--sp-9)' }}>
      {/* 拱门轮廓放大成背景装饰，渐变描边呼应页脚顶线 */}
      <Icon name="arch" size="xl" className="nf-arch" style={{ margin: '0 auto' }} />
      <span className="eyebrow mt-6" style={{ justifyContent: 'center', display: 'flex' }}>
        <span className="dot" />
        404
      </span>
      <h1 className="display" style={{ fontSize: 'clamp(34px,6vw,58px)' }}>
        这一页不存在
      </h1>
      <p className="lede" style={{ margin: 'var(--sp-5) auto 0' }}>
        可能是链接拼错了，也可能是我把某篇文章删掉了。
        不管怎样，从这里回去就好。
      </p>

      <div className="flex gap-3 wrap-gap mt-7" style={{ justifyContent: 'center' }}>
        <Link className="btn btn-solid" href="/">
          回到首页
          <Icon name="arrow-r" size="xs" className="arw" style={{ width: 16, height: 10 }} />
        </Link>
        <Link className="btn btn-ghost" href="/works">
          看项目
        </Link>
        <Link className="btn btn-ghost" href="/posts">
          读文章
        </Link>
      </div>

      <Icon name="wave" size="md" tone="sage" style={{ margin: 'var(--sp-8) auto 0', opacity: 0.6 }} />
    </div>
  );
}
