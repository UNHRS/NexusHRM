import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Ellipsis, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

export function Menu({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 min-w-44 origin-[--radix-dropdown-menu-content-transform-origin] rounded-card border bg-surface p-1 shadow-overlay data-[state=open]:animate-menu-in"
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface MenuItemProps {
  icon?: LucideIcon;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children: ReactNode;
}

export function MenuItem({ icon: Icon, danger, disabled, onSelect, children }: MenuItemProps) {
  return (
    <DropdownMenu.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        'flex h-9 cursor-pointer select-none items-center gap-2.5 rounded-badge px-2.5 text-[13px] font-medium outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-background data-[disabled]:opacity-50',
        danger && 'text-destructive-text data-[highlighted]:bg-destructive-soft'
      )}
    >
      {Icon && <Icon size={15} aria-hidden />}
      {children}
    </DropdownMenu.Item>
  );
}

/** The three-dot menu at the end of a table row. */
export function RowMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Menu trigger={<IconButton icon={Ellipsis} label={label} onClick={(event) => event.stopPropagation()} />}>{children}</Menu>
  );
}
