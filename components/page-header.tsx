import type { ElementType, ReactNode } from 'react';

export type CoverTone = 'blue' | 'yellow' | 'teal' | 'indigo' | 'pink' | 'orange';

type PageHeaderProps = {
  icon: ElementType;
  tone?: CoverTone;
  title: string;
  description: string;
  actions?: ReactNode;
  meta?: ReactNode;
};

/** Cover-style page header: coloured banner, overlapping icon tile, title, and meta tags. */
export function PageHeader({ icon: Icon, tone = 'indigo', title, description, actions, meta }: PageHeaderProps) {
  return (
    <header className="cover-header animate-fadeInUp">
      <div className={`cover-header__cover cover--${tone}`}>
        <div className="cover-header__dots" />
      </div>
      <div className="cover-header__body">
        <span className={`sq sq--lg sq--${tone}`}>
          <Icon size={24} />
        </span>
        <div className="d-flex flex-column flex-md-row align-items-start align-items-md-end justify-content-between gap-3">
          <div className="min-w-0">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {actions ? <div className="d-flex flex-wrap gap-2 flex-shrink-0">{actions}</div> : null}
        </div>
        {meta ? <div className="meta-row">{meta}</div> : null}
      </div>
    </header>
  );
}
