import React from 'react';
import type { TabsProps } from '../interface';

export default function Tabs({ items, values, activeKey, onChange }: TabsProps) {
  return (
    <div className="fa-cron-fields" role="group" aria-label="表达式字段">
      {items.map(({ key, label }, index) => (
        <button type="button" key={key} aria-pressed={key === activeKey} onClick={() => onChange(key)}>
          {label}
          <code title={values[index]}>{values[index] || '—'}</code>
        </button>
      ))}
    </div>
  );
}
