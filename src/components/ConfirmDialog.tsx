import { useEffect, useId } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  message: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  message,
  description,
  confirmLabel = 'はい',
  cancelLabel = 'いいえ',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const messageId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={messageId}
        aria-describedby={description ? descriptionId : undefined}
        className="w-full max-w-sm rounded-none border border-foreground/20 bg-background p-6 shadow-lg"
      >
        <p
          id={messageId}
          className="text-center text-sm font-medium leading-relaxed text-foreground md:text-base"
        >
          {message}
        </p>

        {description && (
          <p
            id={descriptionId}
            className="mt-3 border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
          >
            {description}
          </p>
        )}

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-w-24 cursor-pointer rounded-none border border-border bg-background px-5 py-2 text-sm tracking-wider text-foreground transition-colors touch-manipulation hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="min-w-24 cursor-pointer rounded-none border border-red-600 bg-red-600 px-5 py-2 text-sm font-medium tracking-wider text-white transition-colors touch-manipulation hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
