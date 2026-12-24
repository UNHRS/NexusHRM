import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ComponentProps } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary: 'border border-input bg-surface text-foreground hover:bg-background',
  ghost: 'text-muted hover:bg-foreground/5 hover:text-foreground',
  danger: 'bg-destructive text-white hover:bg-destructive-text'
};

const sizes = {
  md: 'h-10 px-4',
  sm: 'h-9 px-3 text-[13px]',
  icon: 'size-9'
};

interface Look {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: LucideIcon;
}

function buttonClass({ variant = 'primary', size = 'md' }: Look, className?: string) {
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold',
    'transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Look {
  /** Shows a spinner and blocks further clicks. */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon: Icon, loading = false, disabled, className, children, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size }, className)}
      {...props}
    >
      {loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
});

interface IconButtonProps extends Omit<ButtonProps, 'children' | 'size'> {
  icon: LucideIcon;
  /** Read by screen readers and shown as a tooltip. */
  label: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ label, ...props }, ref) {
  return <Button ref={ref} variant="ghost" size="icon" aria-label={label} title={label} {...props} />;
});

export function ButtonLink({ variant, size, icon: Icon, className, children, ...props }: ComponentProps<typeof Link> & Look) {
  return (
    <Link className={buttonClass({ variant, size }, className)} {...props}>
      {Icon && <Icon size={16} aria-hidden />}
      {children}
    </Link>
  );
}
