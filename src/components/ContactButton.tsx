import type { ReactNode } from 'react';
import type { NavbarSurfaceTone } from '../utils/navbarTone';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'sm' | 'md';

interface ContactButtonProps {
  onClick?: () => void;
  href?: string;
  download?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: NavbarSurfaceTone;
  className?: string;
  label?: string;
  icon?: ReactNode;
  ariaLabel?: string;
  testId?: string;
}

const BASE_CLASSES =
  'inline-flex items-center justify-center rounded-full font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer select-none shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent';

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'gap-2 min-h-[38px] px-4 py-2 text-[13px] leading-none',
  md: 'gap-2.5 min-h-[46px] px-6 py-3 text-[14px] leading-none',
};

function resolveVariantClass(variant: ButtonVariant, tone: NavbarSurfaceTone): string {
  if (variant === 'primary') {
    if (tone === 'dark') {
      return 'bg-[#1E1B1A] text-white border border-[#1E1B1A] hover:bg-[#312D2B] shadow-[0_8px_24px_rgba(18,16,15,0.18)]';
    }
    return 'liquid-glass-cta-primary';
  }
  if (tone === 'dark') {
    return 'liquid-glass-surface--dark text-[#1E1B1A]';
  }
  return 'liquid-glass-surface text-white';
}

export function ContactButton({
  onClick,
  href,
  download,
  type = 'button',
  variant = 'primary',
  size = 'md',
  tone = 'light',
  className = '',
  label = 'Contact me',
  icon,
  ariaLabel,
  testId,
}: ContactButtonProps) {
  const classes = `${BASE_CLASSES} ${SIZE_CLASSES[size]} ${resolveVariantClass(
    variant,
    tone
  )} ${className}`;

  if (href) {
    return (
      <a
        href={href}
        download={download}
        aria-label={ariaLabel}
        data-testid={testId}
        data-variant={variant}
        onClick={onClick}
        className={classes}
      >
        <span>{label}</span>
        {icon && (
          <span aria-hidden="true" className="inline-flex items-center shrink-0">
            {icon}
          </span>
        )}
      </a>
    );
  }

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      data-testid={testId}
      data-variant={variant}
      onClick={onClick}
      className={classes}
    >
      <span>{label}</span>
      {icon && (
        <span aria-hidden="true" className="inline-flex items-center shrink-0">
          {icon}
        </span>
      )}
    </button>
  );
}
