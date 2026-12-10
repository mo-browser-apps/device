import { useEffect } from 'react';
import { ipc } from '@/gen/ipc';
import type { FeedbackAttachment, SendFeedbackRequest } from '@/gen/feedback';

export type FeedbackResult = 'sent' | 'sent-without-files' | 'failed';

/**
 * Listens for main-process requests to open the feedback form, such as the Help menu item.
 */
export function useOpenFeedbackRequests(onOpen: () => void): void {
  useEffect(() => {
    const subscription = ipc.feedback.OnOpen({}).subscribe({
      next: () => onOpen(),
      error: (error: unknown) => console.error('Open-feedback request stream failed.', error),
    });
    return () => subscription.unsubscribe();
  }, [onOpen]);
}

/**
 * Asks the user for files to attach. Returns an empty list when the picker is canceled.
 */
export async function pickAttachments(): Promise<FeedbackAttachment[]> {
  const { files } = await ipc.feedback.PickAttachments({});
  return files;
}

/**
 * Sends one feedback message through the main process.
 */
export async function sendFeedback(request: SendFeedbackRequest): Promise<FeedbackResult> {
  try {
    const { result } = await ipc.feedback.Send(request);
    return result === 'sent' || result === 'sent-without-files' ? result : 'failed';
  } catch (error) {
    console.error('Could not send feedback.', error);
    return 'failed';
  }
}
