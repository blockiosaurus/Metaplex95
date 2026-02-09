'use client';
import { ButtonHTMLAttributes, ReactNode } from 'react';

interface Button95Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function Button95({ children, className = '', ...props }: Button95Props) {
  return <button className={className} {...props}>{children}</button>;
}
