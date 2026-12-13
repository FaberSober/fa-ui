import { Space, Table, type TableProps, Typography } from 'antd';
import type { ReactNode } from 'react';
import './CompactSystemList.css';

interface CompactSystemListProps {
  title?: string;
  titleExtra?: ReactNode;
  query?: ReactNode;
  children: ReactNode;
  summary?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  embedded?: boolean;
  className?: string;
  'aria-label'?: string;
}

export default function CompactSystemList({
  title,
  titleExtra,
  query,
  children,
  summary,
  toolbar,
  footer,
  embedded,
  className,
  'aria-label': ariaLabel = title,
}: CompactSystemListProps) {
  const heading = title && <Typography.Title level={5} className={titleExtra ? undefined : 'fa-system-list-heading'}>{title}</Typography.Title>;

  return (
    <section
      className={['fa-system-list', embedded ? 'fa-system-list-embedded' : 'fa-full-content', className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
    >
      {summary && <div className="fa-system-list-summary">{summary}</div>}
      {(title || titleExtra || query) && (
        <header className="fa-system-list-header">
          {titleExtra ? <Space size={4} className="fa-system-list-heading">{heading}{titleExtra}</Space> : heading}
          {query}
        </header>
      )}
      {toolbar && <div className="fa-system-list-toolbar">{toolbar}</div>}
      {children}
      {footer && <footer className="fa-system-list-footer">{footer}</footer>}
    </section>
  );
}

export function CompactListTable<RecordType extends object>({
  className,
  fill,
  ...props
}: TableProps<RecordType> & { fill?: boolean }) {
  return (
    <Table
      size="small"
      {...props}
      className={['fa-system-list-table', fill && 'fa-system-list-native-table', className].filter(Boolean).join(' ')}
    />
  );
}
