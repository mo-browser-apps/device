import { app, workspace, Menu, MenuItem, MenuWithRole } from '@mobrowser/api';

const DISPLAY_NAME = 'MōDevice';
const REPOSITORY_URL = 'https://github.com/mo-browser-apps/device';

/**
 * Shows app details in a native dialog and links to the source repository.
 */
async function showAbout(): Promise<void> {
  const result = await app.showMessageDialog({
    type: 'info',
    message: `${DISPLAY_NAME} ${app.version}`,
    informativeText: `${app.description}\n\nPowered by MōBrowser.\n\n${app.copyright}`,
    buttons: [
      { label: 'Close', type: 'primary' },
      { label: 'Open GitHub Repository...', type: 'secondary' },
    ],
  });
  if (result.button.type === 'secondary') {
    workspace.openUrl(REPOSITORY_URL);
  }
}

/**
 * Builds the native application menu used by the main process.
 */
export function buildApplicationMenu(onSendFeedback: () => void): Menu {
  const appMenu = new MenuWithRole({
    role: 'macAppMenu',
    items: [
      new MenuItem({
        id: 'about',
        label: `About ${DISPLAY_NAME}`,
        action: () => void showAbout().catch(() => {}),
      }),
      // MōBrowser leaves this item out of builds without an update server.
      'checkForUpdates',
      'separator',
      'macHideApp',
      'macHideOthers',
      'macShowAll',
      'separator',
      new MenuItem({
        id: 'quit',
        label: `Quit ${DISPLAY_NAME}`,
        shortcut: 'CommandOrControl+Q',
        action: () => app.quit(),
      }),
    ],
  });

  const editMenu = new MenuWithRole({
    role: 'editMenu',
    items: ['undo', 'redo', 'separator', 'cut', 'copy', 'paste', 'selectAll'],
  });

  const windowMenu = new MenuWithRole({ role: 'windowMenu', items: ['minimizeWindow'] });

  const helpMenu = new MenuWithRole({
    role: 'helpMenu',
    items: [new MenuItem({ id: 'sendFeedback', label: 'Send Feedback…', action: onSendFeedback })],
  });

  return new Menu({ items: [appMenu, editMenu, windowMenu, helpMenu] });
}
