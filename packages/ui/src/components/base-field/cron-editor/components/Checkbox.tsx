import React from 'react';
import type { CheckboxProps } from '../interface';

export default function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)}>
      {label}
    </button>
  );
}
