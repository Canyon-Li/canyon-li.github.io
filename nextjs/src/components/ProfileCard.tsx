import { Icon } from '@/components/Icon';
import { Tag } from '@/components/ui';
import { site } from '@/lib/site';

/**
 * 档案卡：头像 + 身份标签 + 信息行 + 便签。
 * 首页「关于」段与关于页共用这一份——两处曾经整块复制，
 * 改一个字段要记得改两个地方，现在只有 note 文案允许不同。
 */
export function ProfileCard({ note }: { note: string }) {
  return (
    <>
      <div className="card-profile">
        <span className="avatar" aria-hidden="true">
          C
        </span>
        <div>
          <div className="h4">{site.name}</div>
          <div className="body-sm">{site.job}</div>
          <div className="flex gap-2 mt-2">
            <Tag>Agent</Tag>
            <Tag variant="wood">RAG</Tag>
            <Tag variant="ink">安全</Tag>
          </div>
        </div>
      </div>

      <dl className="profile-list">
        {site.location ? (
          <div className="about-row">
            <dt>现居</dt>
            <dd>{site.location}</dd>
          </div>
        ) : null}
        <div className="about-row">
          <dt>职业</dt>
          <dd>{site.job}</dd>
        </div>
        <div className="about-row">
          <dt>在做</dt>
          <dd>Agent 运行时与 RAG</dd>
        </div>
        <div className="about-row">
          <dt>邮箱</dt>
          <dd className="mono">{site.email}</dd>
        </div>
        <div className="about-row">
          <dt>状态</dt>
          <dd>
            <span className="badge badge-live">持续开源</span>
          </dd>
        </div>
      </dl>

      <div className="note mt-6">
        <Icon name="star" size="xs" className="note-star" />
        {note}
      </div>
    </>
  );
}
