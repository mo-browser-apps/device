import { app, type BrowserWindow } from '@mobrowser/api';
import * as process from 'node:process';
import { shouldDownloadUpdatesAutomatically } from './settings';

/**
 * Drover sets `app.updateServerUrl` in mobrowser.conf.json for each release build. It is empty in
 * the repository, so builds made elsewhere have no updates.
 */
const UPDATE_SERVER_URL = __UPDATE_SERVER_URL__;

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
 * Checks the update server and guides the user through downloading and restarting.
 */
export async function checkForUpdates(win: BrowserWindow): Promise<void> {
  if (!UPDATE_SERVER_URL || !app.packaged || (process.platform !== 'darwin' && process.platform !== 'win32')) return;

  let update;
  try {
    update = await app.checkForUpdate(UPDATE_SERVER_URL);
  } catch (error) {
    console.warn('Could not check for application updates.', error);
    return;
  }

  if (!update) return;
  if (typeof update === 'string') {
    console.warn('Could not check for application updates.', update);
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
    if (automaticDownload) {
      console.warn('Could not download the application update.', error);
    } else {
      await showDownloadError(win, error instanceof Error ? error.message : undefined);
    }
    return;
  }

  if (!download.success) {
    if (automaticDownload) {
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
