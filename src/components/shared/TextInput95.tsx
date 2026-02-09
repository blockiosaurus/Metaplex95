'use client';
import { InputHTMLAttributes } from 'react';

interface TextInput95Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function TextInput95({ label, id, ...props }: TextInput95Props) {
  return (
    <div className="field-row-stacked" style={{ width: '100%' }}>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} type="text" {...props} />
    </div>
  );
}
