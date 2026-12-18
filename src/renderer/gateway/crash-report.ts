import { ipc } from '@/gen/ipc';
import type { PendingCrashResponse, SendCrashRequest } from '@/gen/crash_report';

export type CrashResult = 'sent' | 'sent-without-files' | 'refused' | 'failed';

/**
 * Returns the crash of an earlier launch the user hasn't answered yet, or null.
 */
export async function pendingCrash(): Promise<PendingCrashResponse | null> {
  try {
    const crash = await ipc.crashReport.Pending({});
    return crash.found ? crash : null;
  } catch (error) {
    console.error('Could not read the pending crash report.', error);
    return null;
  }
}

/**
 * Sends the pending crash with what the user added, through the main process.
 */
export async function sendCrash(request: SendCrashRequest): Promise<CrashResult> {
  try {
    const { result } = await ipc.crashReport.Send(request);
    return result === 'sent' || result === 'sent-without-files' || result === 'refused'
      ? result
      : 'failed';
  } catch (error) {
    console.error('Could not send the crash report.', error);
    return 'failed';
  }
}

/**
 * Forgets the pending crash, as the user chose not to send it.
 */
export async function declineCrash(): Promise<void> {
  try {
    await ipc.crashReport.Decline({});
  } catch (error) {
    console.error('Could not decline the crash report.', error);
  }
}
