import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button, IconButton } from './Button';

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  testId?: string;
}

const overlayClass = 'fixed inset-0 z-40 bg-sidebar/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in';

function Header({ title, description }: Pick<OverlayProps, 'title' | 'description'>) {
  return (
    <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
      <div>
        <RadixDialog.Title className="text-lg font-semibold tracking-[-0.01em]">{title}</RadixDialog.Title>
        {description ? (
          <RadixDialog.Description className="mt-0.5 text-[13px] leading-5 text-muted">{description}</RadixDialog.Description>
        ) : null}
      </div>
      <RadixDialog.Close asChild>
        <IconButton icon={X} label="Close" className="-mr-2 -mt-1" />
      </RadixDialog.Close>
    </header>
  );
}

/** What had focus when the dialog opened, or the button behind the menu it was opened from. */
function findOpener() {
  const active = document.activeElement as HTMLElement | null;
  const menu = active?.closest('[role="menu"]');
  return menu ? document.getElementById(menu.getAttribute('aria-labelledby') ?? '') : active;
}

/** Props common to both overlays. Radix only returns focus to its own triggers, so that is done here. */
function useContentProps({ description, testId }: Pick<OverlayProps, 'description' | 'testId'>) {
  const opener = useRef<HTMLElement | null>(null);
  return {
    'data-testid': testId,
    ...(description ? {} : { 'aria-describedby': undefined }),
    onOpenAutoFocus: () => {
      opener.current = findOpener();
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      opener.current?.focus();
    }
  };
}

/** A small, focused task in the middle of the screen. */
export function Dialog({ open, onClose, title, description, children, testId }: OverlayProps) {
  const contentProps = useContentProps({ description, testId });
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={overlayClass} />
        <RadixDialog.Content
          {...contentProps}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 flex-col rounded-card bg-surface shadow-overlay focus:outline-none data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in"
        >
          <Header title={title} description={description} />
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** A longer form or detail view; full screen on phones. */
export function Drawer({ open, onClose, title, description, children, testId }: OverlayProps) {
  const contentProps = useContentProps({ description, testId });
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={overlayClass} />
        <RadixDialog.Content
          {...contentProps}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-surface shadow-overlay focus:outline-none data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in sm:max-w-[520px]"
        >
          <Header title={title} description={description} />
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function DialogBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain p-5', className)}>{children}</div>;
}

export function DialogFooter({ children }: { children: ReactNode }) {
  return <footer className="flex justify-end gap-2 border-t bg-subtle px-5 py-3.5 sm:rounded-b-card">{children}</footer>;
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  confirmLabel: string;
  loading?: boolean;
  tone?: 'danger' | 'primary';
  children: ReactNode;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, confirmLabel, loading, tone = 'danger', children }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title} testId="confirm-dialog">
      <DialogBody className="leading-6 text-foreground/85">{children}</DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant={tone} loading={loading} onClick={onConfirm} data-testid="confirm-button">
          {confirmLabel}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
