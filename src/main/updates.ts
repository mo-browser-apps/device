import { app, type BrowserWindow } from '@mobrowser/api';
import * as process from 'node:process';
import { shouldDownloadUpdatesAutomatically } from './settings';

/**
 * Drover sets `app.updateServerUrl` in mobrowser.conf.json for each release build. It is empty in
 * the repository, so builds made elsewhere have no updates.
 */
const UPDATE_SERVER_URL = __UPDATE_SERVER_URL__;

/**
 * Reports whether this build can update itself.
 */
export const UPDATES_ENABLED =
  UPDATE_SERVER_URL !== '' &&
  app.packaged &&
  (process.platform === 'darwin' || process.platform === 'win32');

/**
 * Shows a download failure after the user has chosen to install an update.
 */
async function showDownloadError(win: BrowserWindow, error?: string): Promise<void> {
  await app.showMessageDialog({
    parentWindow: win,
    type: 'error',
    title: 'Software Update',
    message: 'The update could not be downloaded.',
    informativeText: error ?? 'Please try again later.',
    buttons: [{ label: 'Close', type: 'primary' }],
  });
}

/**
 * Shows the outcome of a check that the user started when there is nothing to install.
 */
async function showCheckResult(win: BrowserWindow, error?: string): Promise<void> {
  await app.showMessageDialog({
    parentWindow: win,
    type: error === undefined ? 'info' : 'error',
    title: 'Software Update',
    message: error === undefined ? 'MōDevice is up to date.' : 'Could not check for updates.',
    informativeText: error ?? `Version ${app.version} is the latest version.`,
    buttons: [{ label: 'Close', type: 'primary' }],
  });
}

let checking = false;

/**
 * Checks the update server and guides the user through downloading and restarting.
 * An interactive check also says when the app is up to date or the check failed.
 */
export async function checkForUpdates(win: BrowserWindow, interactive: boolean): Promise<void> {
  if (!UPDATES_ENABLED || checking) return;

  checking = true;
  try {
    await runUpdateCheck(win, interactive);
  } finally {
    checking = false;
  }
}

/**
 * Runs one update check from the request to the restart prompt.
 */
async function runUpdateCheck(win: BrowserWindow, interactive: boolean): Promise<void> {
  let update;
  try {
    update = await app.checkForUpdate(UPDATE_SERVER_URL);
  } catch (error) {
    update = error instanceof Error ? error.message : String(error);
  }

  if (!update) {
    if (interactive) await showCheckResult(win);
    return;
  }
  if (typeof update === 'string') {
    console.warn('Could not check for application updates.', update);
    if (interactive) await showCheckResult(win, update);
    return;
  }

  const automaticDownload = shouldDownloadUpdatesAutomatically();
  if (!automaticDownload) {
    const confirmation = await app.showMessageDialog({
      parentWindow: win,
      type: 'info',
      title: 'Software Update',
      message: `Version ${update.version} is available.`,
      informativeText: 'Would you like to download it now?',
      buttons: [
        { label: 'Download', type: 'primary' },
        { label: 'Later', type: 'secondary' },
      ],
    });

    if (confirmation.button.type !== 'primary') {
      update.dismiss();
      return;
    }
  }

  let download;
  try {
    download = await update.download();
  } catch (error) {
    if (automaticDownload && !interactive) {
      console.warn('Could not download the application update.', error);
    } else {
      await showDownloadError(win, error instanceof Error ? error.message : undefined);
    }
    return;
  }

  if (!download.success) {
    if (automaticDownload && !interactive) {
      console.warn('Could not download the application update.', download.error);
    } else {
      await showDownloadError(win, download.error);
    }
    return;
  }

  const restart = await app.showMessageDialog({
    parentWindow: win,
    type: 'info',
    title: 'Software Update',
    message: 'The update is ready to install.',
    informativeText: 'Restart the app to finish updating.',
    buttons: [
      { label: 'Restart', type: 'primary' },
      { label: 'Later', type: 'secondary' },
    ],
  });

  if (restart.button.type === 'primary') {
    app.restart();
  }
}
