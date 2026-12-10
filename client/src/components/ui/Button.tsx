import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';

const VARIANTS = {
  primary:
    'bg-ink text-bg border border-ink hover:bg-surface hover:text-ink active:bg-surface active:text-ink',
  secondary:
    'bg-surface text-ink border border-ink hover:bg-ink hover:text-bg active:bg-ink active:text-bg',
  subtle:
    'bg-surface text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink',
} as const;

const SIZES = {
  sm: 'px-4 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-sm',
} as const;

export interface ButtonProps {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  to?: string;
  href?: string;
  className?: string;
  children?: ReactNode;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
  [key: string]: any;
}

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  href,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = clsx(
    'group inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 ease-[var(--ease-ui)] disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    className
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
