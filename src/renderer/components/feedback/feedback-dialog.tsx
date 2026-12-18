import { useId, useState, type FormEvent } from 'react';
import { LoaderCircle, Paperclip, X } from 'lucide-react';
import { Modal } from '@/components/modal';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { pickAttachments, sendFeedback, type FeedbackResult } from '@/gateway/feedback';
import type { FeedbackAttachment } from '@/gen/feedback';
import {
  BUTTON_ICON,
  BUTTON_OUTLINE,
  BUTTON_PRIMARY,
  cn,
  FOCUS_RING,
  isInvalidEmail,
  TOGGLE_ITEM,
} from '@/lib/utils';

/** The limits the main process enforces too (src/main/feedback.ts). */
const MAX_TEXT_LENGTH = 5000;
const MAX_ATTACHMENTS = 10;
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

const CATEGORIES = [
  ['bug', 'Bug'],
  ['feature', 'Feature'],
  ['question', 'Question'],
  ['other', 'Other'],
] as const;

export const TEXT_FIELD =
  'w-full rounded-lg border bg-background/55 px-3 py-2 text-sm placeholder:text-muted-foreground ' +
  `disabled:opacity-50 ${FOCUS_RING}`;

/**
 * Formats a file size for the attachment list.
 */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Explains which attachments prevent sending, or returns null when all of them can be sent.
 */
function attachmentProblem(files: FeedbackAttachment[]): string | null {
  const empty = files.filter((file) => file.size === 0);
  if (empty.length > 0) {
    const names = empty.map((file) => `“${file.name}”`).join(', ');
    return empty.length === 1
      ? `${names} is empty. Remove it to send.`
      : `${names} are empty. Remove them to send.`;
  }
  const tooLarge = files.filter((file) => file.size > MAX_ATTACHMENT_BYTES);
  if (tooLarge.length > 0) {
    const names = tooLarge.map((file) => `“${file.name}”`).join(', ');
    return tooLarge.length === 1
      ? `${names} is larger than 20 MB. Remove it to send.`
      : `${names} are larger than 20 MB. Remove them to send.`;
  }
  const extra = files.length - MAX_ATTACHMENTS;
  if (extra > 0) {
    return `You can attach up to ${MAX_ATTACHMENTS} files. Remove ${extra} to send.`;
  }
  return null;
}

/**
 * Asks for an optional reply address and explains an invalid one once the field loses focus.
 */
export function EmailField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [isTouched, setIsTouched] = useState(false);
  const showError = isTouched && isInvalidEmail(value);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Email (optional)
      </label>
      <input
        id={id}
        type="email"
        value={value}
        spellCheck={false}
        disabled={disabled}
        placeholder="you@example.com"
        aria-invalid={showError}
        aria-describedby={`${id}-hint`}
        onBlur={() => setIsTouched(true)}
        onChange={(event) => onChange(event.target.value)}
        className={TEXT_FIELD}
      />
      <p
        id={`${id}-hint`}
        role={showError ? 'alert' : undefined}
        className={cn('text-xs text-muted-foreground', showError && 'text-destructive')}
      >
        {showError ? 'Enter a valid email address.' : 'Only used to reply to you.'}
      </p>
    </div>
  );
}

/**
 * Collects a message, an optional reply email, and optional files, then sends them to the developers.
 */
export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState('');
  const [email, setEmail] = useState('');
  const [files, setFiles] = useState<FeedbackAttachment[]>([]);
  const [pickFailed, setPickFailed] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const categoryId = useId();
  const textId = useId();

  const problem = attachmentProblem(files);
  const canSend = text.trim() !== '' && problem === null && !isInvalidEmail(email) && !isSending;

  const attachFiles = async () => {
    setPickFailed(false);
    try {
      const picked = await pickAttachments();
      setFiles((current) => [...current, ...picked]);
    } catch {
      setPickFailed(true);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    setIsSending(true);
    setResult(null);
    setResult(
      await sendFeedback({
        text: text.trim(),
        category,
        email: email.trim(),
        attachmentIds: files.map((file) => file.id),
      }),
    );
    setIsSending(false);
  };

  if (result === 'sent' || result === 'sent-without-files') {
    return (
      <Modal
        key="sent"
        title="Thanks for your feedback!"
        description={
          result === 'sent'
            ? 'Your message was sent.'
            : 'Feedback sent. Files couldn’t be attached.'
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
      title="Send Feedback"
      description="Report a problem, ask a question, or tell us what you’d like to see."
      busy={isSending}
      onClose={onClose}
    >
      <form onSubmit={(event) => void submit(event)}>
        <div className="flex max-h-[calc(100vh-14rem)] flex-col gap-4 overflow-y-auto px-6 py-1">
          <div className="flex items-center justify-between gap-4">
            <span id={categoryId} className="text-sm font-medium">
              Category
            </span>
            <ToggleGroup
              type="single"
              value={category}
              disabled={isSending}
              aria-labelledby={categoryId}
              onValueChange={setCategory}
              className="shrink-0 rounded-lg bg-muted p-1"
            >
              {CATEGORIES.map(([value, label]) => (
                <ToggleGroupItem key={value} value={value} className={TOGGLE_ITEM}>
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={textId} className="text-sm font-medium">
              Message
            </label>
            <textarea
              id={textId}
              value={text}
              maxLength={MAX_TEXT_LENGTH}
              rows={4}
              autoFocus
              required
              disabled={isSending}
              placeholder="What happened, or what would you like to change?"
              onChange={(event) => setText(event.target.value)}
              className={cn(TEXT_FIELD, 'resize-none')}
            />
          </div>

          <EmailField value={email} disabled={isSending} onChange={setEmail} />

          <div className="flex flex-col gap-2">
            {files.length > 0 && (
              <ul aria-label="Attached files" className="flex flex-col gap-1.5">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-3 rounded-lg border bg-background/55 px-3 py-1.5 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <span
                      className={cn(
                        'shrink-0 text-xs text-muted-foreground',
                        (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES) && 'text-destructive',
                      )}
                    >
                      {formatSize(file.size)}
                    </span>
                    <button
                      type="button"
                      disabled={isSending}
                      aria-label={`Remove ${file.name}`}
                      onClick={() =>
                        setFiles((current) => current.filter((other) => other.id !== file.id))
                      }
                      className={BUTTON_ICON}
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isSending}
                onClick={() => void attachFiles()}
                className={cn(BUTTON_OUTLINE, 'shrink-0')}
              >
                <Paperclip className="size-4" />
                Attach Files…
              </button>
              <p className="text-xs text-muted-foreground">
                Screenshots or logs, up to {MAX_ATTACHMENTS} files of 20 MB each.
              </p>
            </div>
            {problem && (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            )}
            {pickFailed && (
              <p role="alert" className="text-sm text-destructive">
                Could not attach the files.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-5">
          {result === 'failed' && (
            <p role="alert" className="mr-auto text-sm text-destructive">
              Could not send your feedback. Check your connection and try again.
            </p>
          )}
          <button type="button" disabled={isSending} onClick={onClose} className={BUTTON_OUTLINE}>
            Cancel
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
