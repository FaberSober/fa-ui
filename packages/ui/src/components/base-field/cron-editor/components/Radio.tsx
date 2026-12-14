import React from 'react';
import type { RadioProps } from '../interface';

export default function Radio({ label, checked, onChange }: RadioProps) {
  return (
    <label className="fa-cron-radio">
      <input type="radio" checked={checked} onChange={() => onChange(true)} />
      {label}
    </label>
  );
}
