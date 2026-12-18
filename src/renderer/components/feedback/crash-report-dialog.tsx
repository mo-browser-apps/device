import { useId, useState, type FormEvent } from 'react';
import { LoaderCircle } from 'lucide-react';
import { EmailField, TEXT_FIELD } from '@/components/feedback/feedback-dialog';
import { Modal } from '@/components/modal';
import { declineCrash, sendCrash, type CrashResult } from '@/gateway/crash-report';
import type { PendingCrashResponse } from '@/gen/crash_report';
import { BUTTON_OUTLINE, BUTTON_PRIMARY, cn, FOCUS_RING, isInvalidEmail } from '@/lib/utils';

const MAX_COMMENT_LENGTH = 1000;

/**
 * Labels an opt-in file for the report with a note on what it holds.
 */
function FileOption({
  label,
  note,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  note: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className={cn('mt-0.5 size-4 shrink-0 accent-primary', FOCUS_RING)}
      />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </span>
    </label>
  );
}

/**
 * Asks whether to send the crash of an earlier launch to the developers. Closing it decides
 * nothing, so the next launch asks again.
 */
export function CrashReportDialog({
  crash,
  onClose,
}: {
  crash: PendingCrashResponse;
  onClose: () => void;
}) {
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [includeLog, setIncludeLog] = useState(false);
  const [includeDump, setIncludeDump] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<CrashResult | null>(null);
  const commentId = useId();

  const canSend = !isInvalidEmail(email) && !isSending;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    setIsSending(true);
    setResult(null);
    setResult(
      await sendCrash({ comment: comment.trim(), email: email.trim(), includeLog, includeDump }),
    );
    setIsSending(false);
  };

  const decline = () => {
    void declineCrash();
    onClose();
  };

  if (result === 'sent' || result === 'sent-without-files' || result === 'refused') {
    return (
      <Modal
        key="done"
        title={result === 'refused' ? 'The report couldn’t be sent.' : 'Thanks for the report!'}
        description={
          result === 'sent'
            ? 'Your report was sent.'
            : result === 'sent-without-files'
              ? 'Report sent. Files couldn’t be attached.'
              : undefined
        }
        onClose={onClose}
      >
        <div className="flex justify-end px-6 pb-5">
          <button type="button" autoFocus onClick={onClose} className={BUTTON_PRIMARY}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      key="form"
      title="MōDevice ran into a problem last time. Send a report?"
      busy={isSending}
      onClose={onClose}
    >
      <form onSubmit={(event) => void submit(event)}>
        <div className="flex max-h-[calc(100vh-14rem)] flex-col gap-4 overflow-y-auto px-6 py-1">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={commentId} className="text-sm font-medium">
              What were you doing? (optional)
            </label>
            <textarea
              id={commentId}
              value={comment}
              maxLength={MAX_COMMENT_LENGTH}
              rows={3}
              autoFocus
              disabled={isSending}
              onChange={(event) => setComment(event.target.value)}
              className={cn(TEXT_FIELD, 'resize-none')}
            />
          </div>

          <EmailField value={email} disabled={isSending} onChange={setEmail} />

          {crash.hasLog && (
            <FileOption
              label="Include log"
              note="May contain personal data"
              checked={includeLog}
              disabled={isSending}
              onChange={setIncludeLog}
            />
          )}
          {crash.hasDump && (
            <FileOption
              label="Include crash dump"
              note="A copy of part of the app’s memory. May contain personal data"
              checked={includeDump}
              disabled={isSending}
              onChange={setIncludeDump}
            />
          )}

          <details className="group text-sm">
            <summary
              className={cn(
                'w-fit cursor-pointer rounded-md font-medium text-muted-foreground',
                'hover:text-foreground',
                FOCUS_RING,
              )}
            >
              Show details
            </summary>
            <p className="mt-2 text-xs text-muted-foreground">
              May contain file names or other personal data
            </p>
            <pre className="mt-1.5 max-h-48 overflow-auto rounded-lg border bg-background/55 p-3 font-mono text-xs">
              {crash.reportJson}
            </pre>
          </details>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-5">
          {result === 'failed' && (
            <p role="alert" className="mr-auto text-sm text-destructive">
              The report couldn’t be sent. Check your connection and try again.
            </p>
          )}
          <button type="button" disabled={isSending} onClick={decline} className={BUTTON_OUTLINE}>
            Don’t Send
          </button>
          <button type="submit" disabled={!canSend} className={BUTTON_PRIMARY}>
            {isSending && (
              <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
            )}
            {result === 'failed' ? 'Try Again' : 'Send'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
